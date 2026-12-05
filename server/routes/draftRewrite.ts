import { Router } from "express";
import { DEFAULT_MODEL } from "../config/models";
import { getGeminiClient } from "../geminiClient";
import { buildRewriteDraftPrompt } from "../prompts/specializedPrompts";
import { buildDraftAnalysisPrompt } from "../prompts/draftAnalysisPrompt";
import { reviewDraft } from "../draftReview";
import { generateJson, jsonRoute, score, sseRoute, streamTextToSSE } from "./helpers";

export const draftRewriteRouter = Router();

const DEFAULT_CLIENT_ROLE = 'Impacted Enterprise Tech Lead / DevOps Engineer';

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);

/** Normalizes the model's client-persona object, filling defaults for anything missing. */
function normalizePersona(persona: any, clientRole: string) {
  if (!persona) return undefined;
  const storyline = persona.storylineClarity;
  return {
    clientRole: String(persona.clientRole || clientRole),
    emotionalResponse: String(persona.emotionalResponse || "Neutral & reviewing"),
    trustLevel: String(persona.trustLevel || "Moderate Trust"),
    overallImpression: String(persona.overallImpression || ""),
    wantsIncluded: strings(persona.wantsIncluded),
    wantsExcluded: strings(persona.wantsExcluded),
    missingElements: strings(persona.missingElements),
    storylineClarity: {
      status: String(storyline?.status || "CLEAR_AND_LOGICAL"),
      flowEvaluation: String(storyline?.flowEvaluation || "Logical narrative flow."),
      stages: Array.isArray(storyline?.stages)
        ? storyline.stages.map((st: any) => ({
            stage: String(st.stage || ''),
            status: st.status === 'clear' || st.status === 'fuzzy' || st.status === 'missing' ? st.status : 'clear',
            feedback: String(st.feedback || '')
          }))
        : [],
      recommendedStructure: storyline?.recommendedStructure ? String(storyline.recommendedStructure) : undefined
    }
  };
}

// Rewrite a draft with the chosen stance (streamed)
draftRewriteRouter.post("/rewrite-draft-stream", sseRoute("Rewrite draft stream", async (req, res) => {
  const ai = getGeminiClient(req);
  const {
    draftText = '',
    clarityScore = 50,
    toneScore = 50,
    liabilityScore = 50,
    reorderForFlow = true,
    selectedSuggestions = [],
    userComments = '',
    detectedLanguage = 'AUTO',
    model = DEFAULT_MODEL,
    casePresetDirective = ''
  } = req.body;

  const prompt = buildRewriteDraftPrompt({
    draftText,
    clarityScore,
    toneScore,
    liabilityScore,
    reorderForFlow,
    selectedSuggestions,
    userComments,
    detectedLanguage,
    casePresetDirective
  });

  // Everything the rewrite was allowed to draw on
  const source = [draftText, userComments, ...strings(selectedSuggestions), casePresetDirective].filter((s) => String(s).trim()).join("\n\n");
  await streamTextToSSE(res, ai, model || DEFAULT_MODEL, prompt, {
    finalize: (text) => reviewDraft(ai, model || DEFAULT_MODEL, source, text)
  });
}));

// Analyze a draft from the client's point of view
draftRewriteRouter.post("/analyze-draft", jsonRoute("analyze-draft", async (req, res) => {
  const ai = getGeminiClient(req);
  const { draftText = '', model = DEFAULT_MODEL, clientRole = DEFAULT_CLIENT_ROLE } = req.body;

  const parsed = await generateJson(ai, model || DEFAULT_MODEL, buildDraftAnalysisPrompt(draftText, clientRole), "Empty analysis response");

  res.json({
    clarityScore: score(parsed.clarityScore, 50),
    toneScore: score(parsed.toneScore, 50),
    detectedLanguage: String(parsed.detectedLanguage || "English"),
    summary: String(parsed.summary || "Draft analyzed successfully."),
    strengths: strings(parsed.strengths),
    suggestions: strings(parsed.suggestions),
    clientPersona: normalizePersona(parsed.clientPersona, clientRole)
  });
}));
