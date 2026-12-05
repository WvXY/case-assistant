import type { DraftReview, QuickVariantId } from '@/src/lib/gemini';
import type { LanguageType, QuickTonePreset } from '@/src/types';
import { INTERNAL_NOTE_MARKER as NOTE_MARKER } from '@/shared/noteTemplates';

export type VariantTexts = Record<QuickVariantId, string>;

export type VariantReviews = Partial<Record<QuickVariantId, DraftReview>>;

export const EMPTY_VARIANTS: VariantTexts = { DIRECT: '', BALANCED: '', EMPATHETIC: '' };

export interface QuickGenerationHistoryItem {
  id: string;
  timestamp: number;
  previousEmail: string;
  quickNotes: string;
  /** Only present on items saved by older versions. */
  tonePreset?: QuickTonePreset;
  directness?: number;
  empathy?: number;
  language: LanguageType;
  outputEmail: string;
  selectedVariantId?: QuickVariantId;
  variantTexts?: VariantTexts;
}


/** Splits a generated reply into the customer email and the +++INT+++ internal note. */
export function splitInternalNote(text: string): { email: string; note: string } {
  const i = text.indexOf(NOTE_MARKER);
  return i === -1 ? { email: text.trim(), note: '' } : { email: text.substring(0, i).trim(), note: text.substring(i).trim() };
}

/** Joins an email body and internal note back into one reply. */
export function joinInternalNote(email: string, note: string): string {
  if (!note) return email;
  if (!email) return note;
  return `${email}\n\n${note}`;
}
