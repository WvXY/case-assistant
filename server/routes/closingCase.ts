import { Router } from "express";
import { DEFAULT_MODEL } from "../config/models";
import { getGeminiClient } from "../geminiClient";
import {
  buildClosingCasePrompt,
  detectInboundCaseLanguage,
  CLOSING_LANGS,
  LANGUAGE_LABELS,
  type ClosingLang
} from "../prompts/closingCasePrompt";
import { reviewDraft, type DraftReview } from "../draftReview";
import { cleanPlainTextOutput, generateJson, jsonRoute } from "./helpers";

export const closingCaseRouter = Router();

/** What every closing email says by policy, so the draft check doesn't strip it for being absent from the notes. */
function standardClosingContent(closingType: string, lastContactDate: string): string {
  return [
    "STANDARD CLOSING CONTENT (required in every closing email):",
    "- The customer can reply within 15 days to reopen this case; after 15 days, they should open a new support case.",
    "- A short feedback questionnaire will be sent shortly.",
    closingType === 'GHOST'
      ? `- The case is being closed because the customer has not replied since our last update${lastContactDate ? ` on ${lastContactDate}` : ''}.`
      : "- The customer confirmed the issue is resolved, so the case is being closed.",
  ].join("\n");
}

const isClosingLang =(value: string): value is ClosingLang => (CLOSING_LANGS as readonly string[]).includes(value);

// Customer closing email (in every supported language) plus the internal closing note
closingCaseRouter.post("/closing-case", jsonRoute("closing-case", async (req, res) => {
  const ai = getGeminiClient(req);
  const {
    caseNotes = '',
    closingType = 'NORMAL', // 'NORMAL' | 'GHOST'
    customerLanguage = 'AUTO', // 'AUTO' | 'JP' | 'EN' | 'TC' | 'SC' | 'KR'
    agentName = '',
    userNamesByLanguage = {},
    lastContactDate = '',
    instructions = '',
    closingNoteTemplate,
    model = DEFAULT_MODEL
  } = req.body;

  if (!caseNotes || !caseNotes.trim()) {
    res.status(400).json({ error: "Case notes or investigation history is required." });
    return;
  }

  const fallbackDetectedLang = detectInboundCaseLanguage(caseNotes);
  const requestedLang = String(customerLanguage || 'AUTO').toUpperCase();
  const isAutoMode = requestedLang === 'AUTO';

  const prompt = buildClosingCasePrompt({
    caseNotes,
    closingType,
    agentName,
    userNamesByLanguage,
    lastContactDate,
    instructions,
    fallbackDetectedLang,
    requestedLang,
    isAutoMode,
    closingNoteTemplate
  });
  const parsed = await generateJson(ai, model || DEFAULT_MODEL, prompt, "Empty response from AI closing case generator.");

  // A manual choice wins; otherwise trust the model's detection, then the local heuristic.
  const modelLang = String(parsed.detectedLanguage || '').toUpperCase();
  const resolvedLang: ClosingLang =
    !isAutoMode && isClosingLang(requestedLang) ? requestedLang
    : isClosingLang(modelLang) ? modelLang
    : fallbackDetectedLang;

  const rawTC = parsed.closingEmailTC || parsed.closingEmailCN || '';
  const drafts: Record<ClosingLang, string> = {
    EN: cleanPlainTextOutput(parsed.closingEmailEN || ''),
    JP: cleanPlainTextOutput(parsed.closingEmailJP || ''),
    TC: cleanPlainTextOutput(rawTC),
    SC: cleanPlainTextOutput(parsed.closingEmailSC || parsed.closingEmailCN || rawTC),
    KR: cleanPlainTextOutput(parsed.closingEmailKR || '')
  };

  // Check every language version against the case notes, in parallel
  const source = [caseNotes, instructions, standardClosingContent(closingType, lastContactDate)].filter((s) => String(s).trim()).join("\n\n");
  const checked = await Promise.all(
    CLOSING_LANGS.map((lang) => reviewDraft(ai, model || DEFAULT_MODEL, source, drafts[lang]))
  );
  const reviews: Partial<Record<ClosingLang, DraftReview>> = {};
  CLOSING_LANGS.forEach((lang, i) => {
    drafts[lang] = checked[i].text;
    if (checked[i].review) reviews[lang] = checked[i].review;
  });

  const { EN: emailEN, JP: emailJP, TC: emailTC, SC: emailSC, KR: emailKR } = drafts;

  const emailByLang: Record<ClosingLang, string> = {
    EN: emailEN,
    JP: emailJP,
    TC: emailTC,
    SC: emailSC,
    KR: emailKR || emailEN
  };

  res.json({
    closingEmail: emailByLang[resolvedLang] || emailEN || emailJP,
    detectedLanguage: resolvedLang,
    detectedLanguageLabel: LANGUAGE_LABELS[resolvedLang],
    closingEmailEN: emailEN,
    closingEmailJP: emailJP,
    closingEmailTC: emailTC,
    closingEmailSC: emailSC,
    closingEmailKR: emailKR,
    closingEmailCN: resolvedLang === 'SC' ? emailSC : emailTC,
    internalClosingNote: parsed.internalClosingNote || '',
    ticketSummary: parsed.ticketSummary || '',
    impactedService: parsed.impactedService || '',
    issueSolved: parsed.issueSolved || '',
    workPerformed: parsed.workPerformed || '',
    documentation: cleanPlainTextOutput(parsed.documentation || ''),
    closingType,
    reviews
  });
}));
