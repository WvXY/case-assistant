/** Never echo SDK errors: they can contain request data, keys or model output. */
export class MissingApiKeyError extends Error {
  constructor() {
    super('No Gemini API key configured. Add a key in Settings → AI & Defaults.');
  }
}

export function publicAiError(error: unknown) {
  if (error instanceof MissingApiKeyError) return { status: 401, error: error.message };
  const status = Number((error as { status?: unknown })?.status);
  const message = error instanceof Error ? error.message : '';
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid/i.test(message)) {
    return { status: 403, error: 'API key not valid or access denied. Check your key in Settings → AI & Defaults.' };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/.test(message)) {
    return { status: 429, error: 'API quota exceeded. Please try again later.' };
  }
  if (status === 503) return { status, error: 'The AI model is overloaded. Try again shortly.' };
  if (status === 404) return { status, error: 'Model unavailable. Choose another model in Settings → AI & Defaults.' };
  if (/\bSAFETY\b|HARM_CATEGORY/.test(message)) return { status: 422, error: 'SAFETY: The model declined this request.' };
  return { status: 502, error: 'The AI service could not complete this request. Please try again.' };
}
