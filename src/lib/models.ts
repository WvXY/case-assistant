/**
 * Gemini models selectable in Settings → AI. The first one is the default.
 * All of them support Google Search grounding (used by the Fact Checker).
 * See https://ai.google.dev/gemini-api/docs/models
 */
export const MODEL_OPTIONS = [
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', description: 'Strongest reasoning, slowest (default)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon', description: 'Frontier intelligence, moderate speed' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', description: 'Fast, general purpose' },
] as const;

export const DEFAULT_MODEL: string = MODEL_OPTIONS[0].id;

/** Returns the saved model if it is still offered, otherwise the default (handles retired models). */
export function resolveModel(saved?: string): string {
  return MODEL_OPTIONS.some((o) => o.id === saved) ? (saved as string) : DEFAULT_MODEL;
}
