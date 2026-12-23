import type { DraftReview, QuickVariantId } from '@/src/lib/gemini';
import type { LanguageType, QuickTonePreset } from '@/src/types';
import { INTERNAL_NOTE_MARKER as NOTE_MARKER } from '@/shared/noteTemplates';
import type { QuickVariantTexts } from '@/shared/quickReplyVariants';

export type VariantTexts = QuickVariantTexts;

export interface Reply {
  status: 'idle' | 'running' | 'done' | 'error';
  text: string;
  review?: DraftReview;
  error?: string;
  durationMs?: number;
}

export type Replies = Record<QuickVariantId, Reply>;

export interface ReplyInputs {
  previousEmail: string;
  quickNotes: string;
  directness?: number;
  empathy?: number;
  language: LanguageType;
}

export interface QuickGenerationHistoryItem extends ReplyInputs {
  id: string;
  timestamp: number;
  /** Only present on items saved by older versions. */
  tonePreset?: QuickTonePreset;
  outputEmail: string;
  selectedVariantId: QuickVariantId;
  variantTexts: VariantTexts;
}

export { splitQuickReply as splitInternalNote } from '@/shared/quickReplyVariants';

/** A pasted or edited note must never silently become part of the customer email. */
export function joinInternalNote(email: string, note: string): string {
  if (!note) return email;
  const marked = note.startsWith(NOTE_MARKER) ? note : `${NOTE_MARKER}\n${note}`;
  return email ? `${email}\n\n${marked}` : marked;
}
