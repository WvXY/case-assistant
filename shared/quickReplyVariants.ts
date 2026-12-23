import { INTERNAL_NOTE_MARKER } from './noteTemplates';

/** Length changes how much context to give, not the user's tone settings. */
export type QuickVariantId = 'CONCISE' | 'DEFAULT' | 'EXTENDED';
export type QuickVariantTexts = Record<QuickVariantId, string>;

export interface QuickVariantMeta {
  id: QuickVariantId;
  label: string;
  badge: string;
  tagline: string;
  lengthDirective: string;
}

export const QUICK_VARIANTS_CONFIG: readonly QuickVariantMeta[] = [
  {
    id: 'CONCISE',
    label: 'Concise',
    badge: 'Concise',
    tagline: 'The answer and what to do next',
    lengthDirective: 'Keep the reply brief. Leave out background the reader does not need to act, but retain every answer, caveat and required step.',
  },
  {
    id: 'DEFAULT',
    label: 'Default',
    badge: 'Default',
    tagline: 'An answer with supporting context',
    lengthDirective: 'Give the answer, enough context to understand it and any next steps. Let the complexity of the question determine how much detail to include.',
  },
  {
    id: 'EXTENDED',
    label: 'Extended',
    badge: 'Extended',
    tagline: 'More explanation and step-by-step guidance',
    lengthDirective: 'Walk the reader through the reasoning and steps in detail. Explain how to check the result when the notes support it. Avoid repetition and speculation.',
  },
];

export function createEmptyQuickVariantTexts(): QuickVariantTexts {
  return { CONCISE: '', DEFAULT: '', EXTENDED: '' };
}

// Prefer current keys when a saved record contains multiple generations of IDs.
const historyKeys: Record<QuickVariantId, string[]> = {
  CONCISE: ['CONCISE', 'SHORT', 'DIRECT'],
  DEFAULT: ['DEFAULT', 'MEDIUM', 'BALANCED'],
  EXTENDED: ['EXTENDED', 'LONG', 'EMPATHETIC'],
};

export function normalizeQuickVariantId(value: unknown): QuickVariantId {
  if (typeof value === 'string') {
    for (const { id } of QUICK_VARIANTS_CONFIG) {
      if (historyKeys[id].includes(value)) return id;
    }
  }
  return 'DEFAULT';
}

export function normalizeQuickVariantTexts(value: unknown, fallback = ''): QuickVariantTexts {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const texts = createEmptyQuickVariantTexts();
  for (const { id } of QUICK_VARIANTS_CONFIG) {
    const text = historyKeys[id].map((key) => record[key]).find((s): s is string => typeof s === 'string' && !!s.trim());
    texts[id] = text ?? (typeof fallback === 'string' ? fallback : '');
  }
  return texts;
}

const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Count Unicode code points, not UTF-16 units. Small CJK fragments in English don't switch the metric. */
export function formatReplyLengthMetric(emailBody: string): string {
  const text = emailBody.trim();
  if (!text) return '0 words';
  let total = 0;
  let visible = 0;
  let cjkCount = 0;
  for (const char of text) {
    total++;
    if (/\s/.test(char)) continue;
    visible++;
    if (cjk.test(char)) cjkCount++;
  }
  if (cjkCount > total * 0.2) return `${visible} ${visible === 1 ? 'char' : 'chars'}`;
  const words = text.split(/\s+/).length;
  return `${words} ${words === 1 ? 'word' : 'words'}`;
}

/** Preserve typed whitespace. Keep legacy internal notes out of customer-facing text, too. */
export function splitQuickReply(text: string): { email: string; note: string } {
  const normalized = text.replace(/===INTERNAL NOTE===|___Closing Note___/i, INTERNAL_NOTE_MARKER);
  const i = normalized.indexOf(INTERNAL_NOTE_MARKER);
  if (i === -1) return { email: text, note: '' };
  return { email: normalized.slice(0, i).replace(/\r?\n\r?\n$/, ''), note: normalized.slice(i) };
}
