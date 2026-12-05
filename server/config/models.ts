/** Fallback Gemini model when a request doesn't specify one. Override with GEMINI_MODEL. */
export const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-carbon';
