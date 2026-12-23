import { Router } from "express";
import type { GoogleGenAI } from "@google/genai";
import { DEFAULT_MODEL } from "../config/models";
import { getGeminiClient } from "../geminiClient";
import { buildClaimLookupPrompt, buildDocBackedEmailPrompt, buildFactCheckPrompt } from "../prompts/factCheckPrompts";
import { SEARCH_CONFIG, cleanPlainTextOutput, extractJson, jsonRoute, score, type GenerateContentResponse } from "./helpers";

export const factCheckRouter = Router();

const DEFAULT_DOMAIN_CONTEXT = 'Official vendor and product documentation for the technologies mentioned in the text';
const SENTENCE_STATUSES = ['VERIFIED', 'NEEDS_NUANCE', 'INACCURATE', 'UNVERIFIED', 'CONVERSATIONAL'];

interface WebSource {
  title: string;
  url: string;
  domain: string;
}

interface DocCitation extends WebSource {
  refIndex: number;
  snippet: string;
}

function hostnameOf(url: string) {
  const parsed = new URL(url);
  if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Not a web source');
  return parsed.hostname.replace(/^www\./, '');
}

/** Web pages Google Search grounding used for the answer. */
function groundedWebSources(response: GenerateContentResponse): WebSource[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources: WebSource[] = [];
  for (const chunk of chunks as any[]) {
    if (!chunk?.web?.uri) continue;
    const url = String(chunk.web.uri);
    try {
      const domain = hostnameOf(url);
      sources.push({ title: String(chunk.web.title || new URL(url).hostname), url, domain });
    } catch { /* Ignore invalid source links. */ }
  }
  return sources;
}

/** Normalizes the model's officialDocs array. */
function normalizeDocs(docs: unknown, refIndexFallback: (i: number) => number): DocCitation[] {
  if (!Array.isArray(docs)) return [];
  return docs
    .filter((d: any) => typeof d?.url === 'string' && d.url.trim())
    .map((d: any, i: number) => {
      const url = String(d.url || '').trim();
      let domain: string;
      try {
        domain = hostnameOf(url);
      } catch {
        return null;
      }
      return {
        refIndex: Number(d.refIndex) || refIndexFallback(i),
        title: String(d.title || 'Official Documentation').trim(),
        url,
        domain,
        snippet: String(d.snippet || '').trim()
      };
    }).filter(Boolean);
}

const hasSource = (docs: DocCitation[]) => docs.some((d) => /^https?:\/\//i.test(d.url));

/** Normalizes one sentence of a sentence-by-sentence audit. Nothing counts as verified without a source. */
function normalizeSentence(s: any, idx: number) {
  if (typeof s?.originalSentence !== 'string' || !s.originalSentence.trim()) throw new Error('Missing sentence');
  const isMeaningful = s.isMeaningful !== false || String(s.status).toUpperCase() !== 'CONVERSATIONAL';
  const officialDocs = normalizeDocs(s.officialDocs, () => idx + 1);

  const defaultStatus = isMeaningful ? 'UNVERIFIED' : 'CONVERSATIONAL';
  const rawStatus = String(s.status || '').toUpperCase();
  let status = SENTENCE_STATUSES.includes(rawStatus) ? rawStatus : defaultStatus;
  if (isMeaningful && (status === 'CONVERSATIONAL' || (status === 'VERIFIED' && !hasSource(officialDocs)))) status = 'UNVERIFIED';

  const originalSentence = String(s.originalSentence || '').trim();

  return {
    id: Number(s.id) || idx + 1,
    originalSentence,
    isMeaningful,
    status,
    confidence: status === 'UNVERIFIED' ? 0 : score(s.confidence, 50),
    explanation: String(s.explanation || '').trim(),
    suggestedRevision: status === 'UNVERIFIED' ? originalSentence : String(s.suggestedRevision || originalSentence).trim(),
    citationNumbers: Array.isArray(s.citationNumbers) ? s.citationNumbers.map(Number) : [],
    officialDocs
  };
}

/** Do not give an empty or broken model response a perfect score. */
export function auditSentences(raw: unknown) {
  if (!Array.isArray(raw) || !raw.length) throw new Error('Incomplete audit');
  return raw.map(normalizeSentence);
}

/** Share of factual sentences that hold up: verified counts fully, nearly right counts half. */
function accuracyScore(sentences: { isMeaningful: boolean; status: string }[]): number {
  const claims = sentences.filter((s) => s.isMeaningful);
  if (!claims.length) return 100;
  const points = claims.reduce((sum, s) => sum + (s.status === 'VERIFIED' ? 1 : s.status === 'NEEDS_NUANCE' ? 0.5 : 0), 0);
  return Math.round((points / claims.length) * 100);
}

function generateGrounded(ai: GoogleGenAI, model: string, prompt: string) {
  return ai.models.generateContent({
    model: model || DEFAULT_MODEL,
    contents: prompt,
    config: SEARCH_CONFIG
  });
}

// Sentence-by-sentence verification against official documentation
factCheckRouter.post("/fact-check", jsonRoute("fact-check", async (req, res) => {
  const ai = getGeminiClient(req);
  const { text = '', domainContext = DEFAULT_DOMAIN_CONTEXT, strictOfficialOnly = true, model = DEFAULT_MODEL } = req.body;
  if (!text || !text.trim()) {
    res.status(400).json({ error: "Please provide text or an email draft to fact-check." });
    return;
  }

  const response = await generateGrounded(ai, model, buildFactCheckPrompt(text, domainContext, strictOfficialOnly));
  const sources = groundedWebSources(response);

  let parsed: any = {};
  try {
    parsed = JSON.parse(extractJson(response.text || ''));
  } catch {
    throw new Error("Failed to parse structured fact-check audit. Please try again.");
  }

  const sentences = auditSentences(parsed?.sentences);

  res.json({
    overallScore: accuracyScore(sentences),
    detectedLanguage: String(parsed.detectedLanguage || 'English'),
    summary: String(parsed.summary || 'Completed sentence-by-sentence fact check against official documentation.'),
    sentences,
    citedEmail: cleanPlainTextOutput(String(parsed.citedEmail || text)),
    groundedWebSources: sources
  });
}));

// Verify one claim, or turn a rough note into a doc-backed sentence
factCheckRouter.post("/find-official-doc-for-claim", jsonRoute("find-official-doc-for-claim", async (req, res) => {
  const ai = getGeminiClient(req);
  const { claim = '', domainContext = DEFAULT_DOMAIN_CONTEXT, strictOfficialOnly = true, model = DEFAULT_MODEL } = req.body;
  if (!claim || !claim.trim()) {
    res.status(400).json({ error: "Please provide a sentence, claim, or technical question to back with official docs." });
    return;
  }

  const response = await generateGrounded(ai, model, buildClaimLookupPrompt(claim, domainContext, strictOfficialOnly));
  const parsed = JSON.parse(extractJson(response.text || ''));

  const officialDocs = normalizeDocs(parsed.officialDocs, (i) => i + 1);
  const rawStatus = String(parsed.status).toUpperCase();
  const isKnown = ['VERIFIED', 'NEEDS_NUANCE', 'INACCURATE'].includes(rawStatus);
  const status = isKnown && (rawStatus !== 'VERIFIED' || hasSource(officialDocs)) ? rawStatus : 'UNVERIFIED';
  res.json({
    status,
    confidence: status === 'UNVERIFIED' ? 0 : score(parsed.confidence, 50),
    docBackedSentence: status === 'UNVERIFIED' ? claim.trim() : String(parsed.docBackedSentence || claim).trim(),
    explanation: String(parsed.explanation || '').trim(),
    officialDocs
  });
}));

// Write a customer email from notes with its technical statements checked against official docs
factCheckRouter.post("/draft-doc-backed-email", jsonRoute("draft-doc-backed-email", async (req, res) => {
  const ai = getGeminiClient(req);
  const { notes = '', domainContext = DEFAULT_DOMAIN_CONTEXT, strictOfficialOnly = true, model = DEFAULT_MODEL } = req.body;
  if (!notes || !notes.trim()) {
    res.status(400).json({ error: "Please provide rough notes or bullet points to build a doc-backed email." });
    return;
  }

  const response = await generateGrounded(ai, model, buildDocBackedEmailPrompt(notes, domainContext, strictOfficialOnly));
  const parsed = JSON.parse(extractJson(response.text || ''));

  const sentences = auditSentences(parsed?.sentences);

  res.json({
    overallScore: accuracyScore(sentences),
    detectedLanguage: String(parsed.detectedLanguage || 'English'),
    summary: String(parsed.summary || 'Generated a support email from your notes.'),
    draftedCleanEmail: cleanPlainTextOutput(String(parsed.draftedCleanEmail || parsed.citedEmail || '')),
    citedEmail: cleanPlainTextOutput(String(parsed.citedEmail || '')),
    sentences
  });
}));
