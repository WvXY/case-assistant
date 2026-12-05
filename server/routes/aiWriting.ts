import { Router } from "express";
import { DEFAULT_MODEL } from "../config/models";
import { getGeminiClient } from "../geminiClient";
import { analyzeAiWriting, formatIssuesForPrompt } from "../aiWriting";
import { buildHumanizePrompt } from "../prompts/humanizePrompt";
import { cleanPlainTextOutput, jsonRoute } from "./helpers";

export const aiWritingRouter = Router();

// AI-writing pattern check (deterministic, no model call)
aiWritingRouter.post("/ai-writing-check", jsonRoute("ai-writing-check", (req, res) => {
  const { text = '' } = req.body;
  res.json(analyzeAiWriting(String(text)));
}));

// Humanize: minimal edit pass that removes flagged AI-writing patterns, then re-scores
aiWritingRouter.post("/humanize", jsonRoute("humanize", async (req, res) => {
  const { text = '', model = DEFAULT_MODEL } = req.body;
  const source = String(text).trim();
  if (!source) {
    res.status(400).json({ error: "No text to humanize." });
    return;
  }

  const before = analyzeAiWriting(source);
  const flagged = before.issues.length
    ? formatIssuesForPrompt(before.issues)
    : '(The automated detector found nothing specific. Check the text against the rules below and change only what clearly breaks them.)';

  const ai = getGeminiClient(req);
  const response = await ai.models.generateContent({ model: model || DEFAULT_MODEL, contents: buildHumanizePrompt(source, flagged) });
  const revised = cleanPlainTextOutput((response.text || '').trim().replace(/^"""\s*|\s*"""$/g, ''));
  if (!revised) throw new Error("No response text generated");

  res.json({ text: revised, before, after: analyzeAiWriting(revised) });
}));
