import { isNetworkError, SERVER_UNREACHABLE } from '@/src/lib/apiKey';

export type GeminiErrorType = 'SAFETY' | 'QUOTA' | 'AUTH' | 'OVERLOADED' | 'UNKNOWN';

export class GeminiError extends Error {
  constructor(public message: string, public type: GeminiErrorType) {
    super(message);
    this.name = 'GeminiError';
  }
}

/** Maps a raw API/network error to a user-facing GeminiError and throws it. */
export function handleGeminiError(error: any): never {
  const message = error?.message || String(error);
  console.error('Gemini API Error Detail:', error);

  if (isNetworkError(error)) {
    throw new GeminiError(SERVER_UNREACHABLE, 'UNKNOWN');
  }
  if (message.includes('SAFETY') || message.includes('HARM_CATEGORY')) {
    throw new GeminiError('The content was flagged by safety filters. Please try a different draft.', 'SAFETY');
  }
  if (message.includes('429') || message.toLowerCase().includes('quota')) {
    throw new GeminiError('API quota exceeded. Please try again in a few minutes.', 'QUOTA');
  }
  if (
    message.includes('403') ||
    message.includes('API_KEY_INVALID') ||
    message.includes('GEMINI_API_KEY') ||
    message.includes('No Gemini API key') ||
    message.includes('API key not valid')
  ) {
    throw new GeminiError('Invalid or missing Gemini API key. Add your key in Settings (AI tab).', 'AUTH');
  }
  if (message.includes('503') || message.toLowerCase().includes('overloaded')) {
    throw new GeminiError('The AI model is currently overloaded. Please try again shortly.', 'OVERLOADED');
  }
  throw new GeminiError(
    `AI Service Error: ${message.substring(0, 100)}${message.length > 100 ? '...' : ''}`,
    'UNKNOWN'
  );
}

/** Runs an API call, logging failures and rethrowing them as GeminiError. */
export async function withGeminiErrors<T>(name: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(`[Gemini Proxy] Error in ${name}:`, error);
    handleGeminiError(error);
  }
}
