import { MissingApiKeyError, publicAiError } from "./utils/aiError";
import { GoogleGenAI } from "@google/genai";
import { readProducts, buildProductContext } from "./productContext";

/** Request header the browser uses to pass a user-supplied Gemini API key. */
export const API_KEY_HEADER = "x-gemini-api-key";

/**
 * Returns a Gemini client for this request.
 * Uses the key sent by the browser (set in Settings) when present,
 * otherwise falls back to the server's GEMINI_API_KEY environment variable.
 * Products configured in Settings are added to every call's system instruction.
 * The key is never logged or persisted.
 */
export function getGeminiClient(req?: { get(name: string): string | undefined }): GoogleGenAI {
  const requestKey = req?.get(API_KEY_HEADER)?.trim();
  const apiKey = requestKey || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new MissingApiKeyError();

  // A user-supplied key must not outlive its request in a server-side cache.
  const client = new GoogleGenAI({ apiKey });
  const productContext = buildProductContext(readProducts(req));
  return productContext ? withSystemContext(client, productContext) : client;
}

/** Adds `context` to the system instruction of every generateContent / generateContentStream call. */
function withSystemContext(client: GoogleGenAI, context: string): GoogleGenAI {
  const addContext = (params: any) => {
    const existing = params?.config?.systemInstruction;
    const systemInstruction = typeof existing === "string" && existing.trim()
      ? `${existing}\n\n${context}`
      : existing ?? context;
    return { ...params, config: { ...(params?.config || {}), systemInstruction } };
  };
  const models = new Proxy(client.models, {
    get(target, prop, receiver) {
      if (prop === "generateContent" || prop === "generateContentStream") {
        return (params: any) => (target as any)[prop](addContext(params));
      }
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return new Proxy(client, {
    get(target, prop, receiver) {
      return prop === "models" ? models : Reflect.get(target, prop, receiver);
    },
  });
}

export function handleServerError(res: import("express").Response, error: unknown, context: string) {
  const failure = publicAiError(error);
  console.warn(`[${context}] request failed (${failure.status})`);
  if (!res.headersSent) res.status(failure.status).json({ error: failure.error });
}
