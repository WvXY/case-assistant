import type { LanguageType } from '@/src/types';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { getSavedSettings, internalNoteTemplateOf } from '@/src/lib/customization';
import { cleanEmailMarkdown } from './textFormat';
import { withGeminiErrors } from './errors';
import { readSSEStream, type DraftReview } from './http';

export type QuickVariantId = 'DIRECT' | 'BALANCED' | 'EMPATHETIC';

export interface QuickVariantMeta {
  id: QuickVariantId;
  label: string;
  badge: string;
  tagline: string;
  directness: number;
  empathy: number;
}

export const QUICK_VARIANTS_CONFIG: QuickVariantMeta[] = [
  {
    id: 'DIRECT',
    label: 'Direct & Concise',
    badge: 'Direct',
    tagline: 'Action-first solution with minimal pleasantries',
    directness: 90,
    empathy: 30,
  },
  {
    id: 'BALANCED',
    label: 'Balanced Professional',
    badge: 'Balanced',
    tagline: 'Standard professional support clarity',
    directness: 55,
    empathy: 55,
  },
  {
    id: 'EMPATHETIC',
    label: 'Empathetic & Reassuring',
    badge: 'Empathetic',
    tagline: 'Warm, supportive tone acknowledging customer impact',
    directness: 35,
    empathy: 85,
  },
];

export interface QuickEmailVariantResult extends QuickVariantMeta {
  fullText: string;
}

export interface QuickEmailParams {
  previousEmail?: string;
  quickNotes: string;
  directness?: number;
  empathy?: number;
  language?: LanguageType;
  userName?: string;
  userNamesByLanguage?: Partial<Record<LanguageType, string>>;
  model?: string;
}

/** Streams the three quick-email variants side by side. */
export function generateQuickEmailVariantsStream(
  params: QuickEmailParams & {
    onVariantChunk: (variantId: QuickVariantId, text: string) => void;
    onVariantReview?: (variantId: QuickVariantId, review: DraftReview) => void;
  }
): Promise<QuickEmailVariantResult[]> {
  const { onVariantChunk, onVariantReview, ...body } = params;
  const texts: Record<QuickVariantId, string> = { DIRECT: '', BALANCED: '', EMPATHETIC: '' };

  return withGeminiErrors('generateQuickEmailVariantsStream', async () => {
    await readSSEStream('/quick-email-variants-stream', { ...body, model: body.model || DEFAULT_MODEL, internalNoteTemplate: internalNoteTemplateOf(getSavedSettings()) }, (eventData) => {
      if (eventData.variantId && eventData.text !== undefined) {
        const id = eventData.variantId as QuickVariantId;
        texts[id] = cleanEmailMarkdown(eventData.text);
        onVariantChunk(id, texts[id]);
        if (eventData.review) onVariantReview?.(id, eventData.review);
      }
    });

    return QUICK_VARIANTS_CONFIG.map((meta) =>
      meta.id === 'BALANCED'
        ? {
            ...meta,
            directness: body.directness || meta.directness,
            empathy: body.empathy || meta.empathy,
            fullText: texts[meta.id],
          }
        : { ...meta, fullText: texts[meta.id] }
    );
  });
}
