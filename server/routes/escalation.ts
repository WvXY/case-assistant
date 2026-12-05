import { Router } from "express";
import { DEFAULT_MODEL } from "../config/models";
import { ESCALATION_TIMEZONE } from "../config/branding";
import { getGeminiClient } from "../geminiClient";
import { buildFillTemplatePrompt } from "../prompts/escalationPrompt";
import { reviewDraft } from "../draftReview";
import { cleanPlainTextOutput, jsonRoute } from "./helpers";

export const escalationRouter = Router();

// Fill a user-chosen escalation template (consult, bug report, incident, ...) from raw notes
escalationRouter.post("/fill-template", jsonRoute("fill-template", async (req, res) => {
  const ai = getGeminiClient(req);
  const { rawNotes = '', template = '', templateName = '', timezone = '', model = DEFAULT_MODEL } = req.body;

  if (!String(rawNotes).trim()) {
    return res.status(400).json({ error: "Please paste the notes and links to fill the template with." });
  }
  if (!String(template).trim()) {
    return res.status(400).json({ error: "Please choose or write a template first." });
  }
  const tz = String(timezone || '').trim() || ESCALATION_TIMEZONE;
  const name = String(templateName || '').trim().slice(0, 120) || 'Escalation template';

  const response = await ai.models.generateContent({
    model: model || DEFAULT_MODEL,
    contents: buildFillTemplatePrompt({ rawNotes, template, name, tz }),
  });

  const draft = response.text ? cleanPlainTextOutput(response.text.trim()) : "";
  // Correct anything the notes don't support (invented products, IDs, dates, ...)
  const { text: filledText, review } = await reviewDraft(ai, model || DEFAULT_MODEL, String(rawNotes), draft);
  // Links from the raw notes, for quick reference in the UI
  const detectedLinks = Array.from(new Set(String(rawNotes).match(/(https?:\/\/[^\s)\]]+)/g) || []));

  res.json({ filledText, detectedLinks, review });
}));
