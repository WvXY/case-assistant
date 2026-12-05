import { Router } from "express";
import { DEFAULT_MODEL } from "../config/models";
import { teamName } from "../config/branding";
import { getGeminiClient } from "../geminiClient";
import { buildChatSupportPrompt } from "../prompts/chatPrompts";
import { buildChatChoicesPrompt } from "../prompts/chatChoicesPrompt";
import { SEARCH_CONFIG, cleanPlainTextOutput, extractJson, jsonRoute, sseRoute, streamTextToSSE } from "./helpers";

export const chatRouter = Router();

// Live chat reply (streamed)
chatRouter.post("/chat-support-stream", sseRoute("Chat support stream", async (req, res) => {
  const ai = getGeminiClient(req);
  const {
    customerChat = '',
    dialogueMessages = [],
    agentNotes = '',
    chatStance = 'AUTO',
    responseLength = 'CONCISE',
    directness = 75,
    empathy = 55,
    language = 'AUTO',
    agentName = teamName(),
    userNamesByLanguage,
    customStyleDirective = '',
    previousReply = '',
    model = DEFAULT_MODEL
  } = req.body;

  const prompt = buildChatSupportPrompt({
    customerChat,
    dialogueMessages,
    agentNotes,
    chatStance,
    responseLength,
    directness,
    empathy,
    language,
    agentName,
    userNamesByLanguage,
    customStyleDirective,
    previousReply
  });

  await streamTextToSSE(res, ai, model || DEFAULT_MODEL, prompt, { config: SEARCH_CONFIG });
}));

// Three short reply choices for live chat
chatRouter.post("/chat-choices", jsonRoute("chat-choices", async (req, res) => {
  const ai = getGeminiClient(req);
  const {
    customerChat = '',
    dialogueMessages = [],
    agentNotes = '',
    language = 'AUTO',
    agentName = teamName(),
    model = DEFAULT_MODEL
  } = req.body;

  const prompt = buildChatChoicesPrompt({ customerChat, dialogueMessages, agentNotes, language, agentName });
  const response = await ai.models.generateContent({ model: model || DEFAULT_MODEL, contents: prompt, config: SEARCH_CONFIG });
  if (!response.text) throw new Error("Empty response from AI chat choices generator.");
  const parsed = JSON.parse(extractJson(response.text));

  res.json({
    choices: Array.isArray(parsed.choices)
      ? parsed.choices.map((c: any) => ({ ...c, text: cleanPlainTextOutput(c.text || '') }))
      : []
  });
}));
