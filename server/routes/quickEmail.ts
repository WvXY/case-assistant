import { Router } from "express";
import { DEFAULT_MODEL } from "../config/models";
import { teamName } from "../config/branding";
import { getGeminiClient } from "../geminiClient";
import { writeSSE } from "../utils/sse";
import { buildQuickEmailPrompt } from "../prompts/specializedPrompts";
import { reviewDraft } from "../draftReview";
import { cleanPlainTextOutput, sseRoute } from "./helpers";

export const quickEmailRouter = Router();

type QuickVariantId = 'DIRECT' | 'BALANCED' | 'EMPATHETIC';

interface QuickVariantConfig {
  id: QuickVariantId;
  label: string;
  badge: string;
  tagline: string;
  directness: number;
  empathy: number;
  toneDirective: string;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)));

/**
 * The three versions written side by side. Each shifts the user's directness/empathy
 * sliders in its own direction (clamped to a range) and adds a short brief of its own.
 */
function quickVariantConfigs(directness: number, empathy: number): QuickVariantConfig[] {
  return [
    {
      id: 'DIRECT',
      label: 'Direct & Concise',
      badge: '⚡ Direct',
      tagline: 'Action-first solution with minimal pleasantries',
      directness: clamp(directness + 30, 80, 100),
      empathy: clamp(empathy - 25, 10, 35),
      toneDirective: 'The shortest version. Open with the answer or fix, then the steps or commands. A one-line greeting, no background the customer does not need to act, no closing pleasantries beyond the sign-off.'
    },
    {
      id: 'BALANCED',
      label: 'Balanced Professional',
      badge: '⚖️ Balanced',
      tagline: 'Standard professional support clarity',
      directness: clamp(directness, 10, 95),
      empathy: clamp(empathy, 10, 95),
      toneDirective: 'The everyday version. Give the answer, enough context for the customer to understand why (the cause, if known), and the next step, in a courteous, plain voice.'
    },
    {
      id: 'EMPATHETIC',
      label: 'Empathetic & Reassuring',
      badge: '🤝 Empathetic',
      tagline: 'Warm, supportive tone acknowledging customer impact',
      directness: clamp(directness - 25, 15, 45),
      empathy: clamp(empathy + 30, 75, 100),
      toneDirective: 'The warmest version. Open by acknowledging the specific impact or urgency the customer described, then explain and give next steps. Reassure through what is concretely being done; offer follow-up only if the engineer\'s notes say there will be one.'
    }
  ];
}

// Quick Email: three tones streamed side by side
quickEmailRouter.post("/quick-email-variants-stream", sseRoute("Quick email variants stream", async (req, res) => {
  const ai = getGeminiClient(req);
  const {
    previousEmail = '',
    quickNotes = '',
    userName = teamName(),
    userNamesByLanguage,
    directness = 50,
    empathy = 50,
    language = 'AUTO',
    internalNoteTemplate,
    model = DEFAULT_MODEL
  } = req.body;

  const variants = quickVariantConfigs(Number(directness) || 50, Number(empathy) || 50);

  const source = [
    previousEmail.trim() && `CUSTOMER'S EMAIL:\n${previousEmail.trim()}`,
    `ENGINEER'S NOTES:\n${quickNotes.trim()}`
  ].filter(Boolean).join("\n\n");

  const results = await Promise.all(variants.map(async (v) => {
    const prompt = buildQuickEmailPrompt({
      previousEmail,
      quickNotes,
      userName,
      userNamesByLanguage,
      directness: v.directness,
      empathy: v.empathy,
      language,
      toneLabel: v.label,
      toneDirective: v.toneDirective,
      internalNoteTemplate
    });

    const responseStream = await ai.models.generateContentStream({ model: model || DEFAULT_MODEL, contents: prompt });

    let fullText = "";
    for await (const chunk of responseStream) {
      if (chunk.text) {
        fullText += chunk.text;
        writeSSE(res, { variantId: v.id, text: cleanPlainTextOutput(fullText) });
      }
    }

    const { text, review } = await reviewDraft(ai, model || DEFAULT_MODEL, source, cleanPlainTextOutput(fullText));
    writeSSE(res, { variantId: v.id, text, review });

    const { toneDirective: _, ...meta } = v;
    return { ...meta, fullText: text };
  }));

  writeSSE(res, { done: true, variants: results });
  res.end();
}));
