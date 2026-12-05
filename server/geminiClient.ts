import { GoogleGenAI } from "@google/genai";
import { readProducts, buildProductContext } from "./productContext";

/** Request header the browser uses to pass a user-supplied Gemini API key. */
export const API_KEY_HEADER = "x-gemini-api-key";

// Small cache so we don't construct a new client for every request.
const clients = new Map<string, GoogleGenAI>();
const MAX_CACHED_CLIENTS = 20;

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
  if (!apiKey) {
    throw new Error(
      "No Gemini API key configured. Add your key in Settings (AI tab), or set GEMINI_API_KEY on the server."
    );
  }

  let client = clients.get(apiKey);
  if (!client) {
    if (clients.size >= MAX_CACHED_CLIENTS) {
      const oldest = clients.keys().next().value;
      if (oldest !== undefined) clients.delete(oldest);
    }
    client = new GoogleGenAI({ apiKey });
    clients.set(apiKey, client);
  }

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

export function handleServerError(res: any, error: any, context: string) {
  const message = error?.message || String(error);
  console.error(`[Server Error in ${context}]:`, message);
  if (!res.headersSent) {
    const isMissingKey = message.includes("No Gemini API key configured");
    res.status(isMissingKey ? 401 : 500).json({
      error: isMissingKey ? message : `AI processing failed in ${context}: ${message.substring(0, 180)}`,
      details: message
    });
  }
}
