import { QUICK_VARIANTS_CONFIG, splitQuickReply, type QuickVariantId, type QuickVariantMeta } from '@/shared/quickReplyVariants';
import type { LanguageType } from '@/src/types';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { getSavedSettings, internalNoteTemplateOf } from '@/src/lib/customization';
import { cleanEmailMarkdown } from './textFormat';
import { readSSEStream, type DraftReview } from './http';

export { QUICK_VARIANTS_CONFIG, type QuickVariantId, type QuickVariantMeta };

export interface QuickEmailVariantResult extends QuickVariantMeta {
  fullText: string;
  directness: number;
  empathy: number;
  review?: DraftReview;
  durationMs: number;
}

export interface QuickEmailParams {
  previousEmail?: string;
  quickNotes: string;
  directness?: number;
  empathy?: number;
  language?: LanguageType;
  userName?: string;
  userNamesByLanguage?: Partial<Record<LanguageType, string>>;
  internalNoteTemplate?: string;
  model?: string;
}

interface StreamParams extends QuickEmailParams {
  /** Omit to generate all lengths. */
  variantId?: QuickVariantId;
  onVariantChunk: (variantId: QuickVariantId, text: string) => void;
  onVariantReview?: (variantId: QuickVariantId, review: DraftReview) => void;
  onVariantComplete?: (result: QuickEmailVariantResult) => void;
  onVariantError?: (variantId: QuickVariantId, message: string) => void;
}

/** Stream one request per length so a slow review or broken connection cannot block its siblings. */
export async function generateQuickEmailVariantsStream(params: StreamParams): Promise<QuickEmailVariantResult[]> {
  const { variantId, onVariantChunk, onVariantReview, onVariantComplete, onVariantError, ...body } = params;
  const variants = QUICK_VARIANTS_CONFIG.filter(({ id }) => variantId === undefined || variantId === id);
  if (!variants.length || !body.quickNotes?.trim()) throw new Error('Choose a reply length and add your notes first.');
  const request = {
    ...body,
    model: body.model || DEFAULT_MODEL,
    internalNoteTemplate: body.internalNoteTemplate ?? internalNoteTemplateOf(getSavedSettings()),
  };

  const outcomes = await Promise.allSettled(variants.map(async (variant) => {
    const { id } = variant;
    const started = performance.now();
    let fullText = '';
    let review: DraftReview | undefined;
    let failure = '';
    try {
      await readSSEStream('/quick-email-variants-stream', { ...request, variantId: id }, (event) => {
        if (event.done) {
          // Partial chunks are previews only. Commit the matching, reviewed final reply.
          const result = Array.isArray(event.variants) && event.variants.find((item: { id?: string }) => item?.id === id);
          if (typeof result?.fullText === 'string') fullText = cleanEmailMarkdown(result.fullText);
          return;
        }
        if (event.variantId !== id) return;
        if (typeof event.variantError === 'string') failure = event.variantError;
        if (typeof event.text === 'string') onVariantChunk(id, cleanEmailMarkdown(event.text));
        if (event.review) {
          const { changes, missing, failed } = event.review;
          if (Array.isArray(changes) && Array.isArray(missing)) {
            review = { changes: changes.map(String), missing: missing.map(String), failed: failed === true };
            onVariantReview?.(id, review);
          }
        }
      });
      if (failure || !splitQuickReply(fullText).email.trim()) throw new Error('Incomplete reply');
    } catch (error) {
      // Don't surface provider responses or request contents in a toast or log.
      const message = failure || (error instanceof Error && /API key/i.test(error.message)
        ? 'Check your API key in Settings.'
        : 'No complete reply was received. Try again.');
      onVariantError?.(id, message);
      throw new Error(message);
    }
    const result = {
      ...variant, fullText, review, durationMs: performance.now() - started,
      directness: body.directness ?? 50, empathy: body.empathy ?? 50,
    };
    onVariantComplete?.(result);
    return result;
  }));

  const results = outcomes.flatMap((outcome) => outcome.status === 'fulfilled' ? [outcome.value] : []);
  if (!results.length && outcomes[0].status === 'rejected') throw outcomes[0].reason;
  return results;
}
