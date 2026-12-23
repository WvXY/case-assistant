import type { Request, Response } from "express";
import type { GoogleGenAI, GenerateContentConfig, GenerateContentResponse } from "@google/genai";
import { handleServerError } from "../geminiClient";
import { initSSE, writeSSE, writeSSEError } from "../utils/sse";
import { cleanEmailMarkdown as cleanPlainTextOutput } from "../../shared/textFormat";

export { cleanPlainTextOutput };

type Handler = (req: Request, res: Response) => Promise<unknown> | unknown;

/** Wraps a JSON route so any thrown error becomes a JSON error response. */
export function jsonRoute(context: string, handler: Handler) {
  return async (req: Request, res: Response) => {
    try {
      await handler(req, res);
    } catch (error) {
      handleServerError(res, error, context);
    }
  };
}

/** Wraps a server-sent-events route: opens the stream, and reports errors as an SSE error event. */
export function sseRoute(label: string, handler: Handler) {
  return async (req: Request, res: Response) => {
    initSSE(res);
    try {
      await handler(req, res);
    } catch (error) {
      console.warn(`[${label}] stream failed`);
      writeSSEError(res, error);
    }
  };
}

/** Lets the model look things up with Google Search. Responses can't use JSON mode with it; parse with extractJson. */
export const SEARCH_CONFIG: GenerateContentConfig = { tools: [{ googleSearch: {} }] };

interface StreamOptions {
  config?: GenerateContentConfig;
  /** Checks or corrects the finished text. The result is sent as one more event before `done`. */
  finalize?: (text: string) => Promise<{ text: string }>;
}

/**
 * Streams a model reply as SSE `{ text }` events (cleaned full text so far),
 * then a `{ done, fullText }` event, and ends the response.
 */
export async function streamTextToSSE(res: Response, ai: GoogleGenAI, model: string, prompt: string, { config, finalize }: StreamOptions = {}) {
  const responseStream = await ai.models.generateContentStream({ model, contents: prompt, config });
  let fullText = "";
  for await (const chunk of responseStream) {
    if (res.destroyed) return;
    const reason = chunk.candidates?.[0]?.finishReason;
    if (reason && reason !== 'STOP' && reason !== 'FINISH_REASON_UNSPECIFIED') throw new Error(reason);
    if (chunk.text) {
      fullText += chunk.text;
      writeSSE(res, { text: cleanPlainTextOutput(fullText) });
    }
  }
  if (res.destroyed) return;
  let finalText = cleanPlainTextOutput(fullText);
  if (!finalText.trim()) throw new Error("Empty model response");
  if (finalize) {
    const finalized = await finalize(finalText);
    finalText = finalized.text;
    writeSSE(res, finalized);
  }
  writeSSE(res, { done: true, fullText: finalText });
  res.end();
}

/** Calls the model in JSON mode and returns the parsed object. */
export async function generateJson(ai: GoogleGenAI, model: string, prompt: string, emptyMessage: string): Promise<any> {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });
  if (!response.text) throw new Error(emptyMessage);
  return JSON.parse(response.text);
}

/** Pulls a JSON object out of free-form model text (strips ``` fences or surrounding prose). */
export function extractJson(rawText: string): string {
  const text = rawText.trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) return fenceMatch[1].trim();
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  return firstBrace !== -1 && lastBrace > firstBrace ? text.substring(firstBrace, lastBrace + 1) : text;
}

/** Clamps to 0..100, using `fallback` when the value is missing or not a number. */
export function score(value: unknown, fallback: number): number {
  const n = value === null || value === undefined || value === "" ? NaN : Number(value);
  return Math.max(0, Math.min(100, Number.isFinite(n) ? n : fallback));
}

export type { GenerateContentResponse };
