import { normalizeQuickVariantId, normalizeQuickVariantTexts, splitQuickReply, type QuickVariantId } from '@/shared/quickReplyVariants';
import type { LanguageType } from '@/src/types';
import type { QuickGenerationHistoryItem, VariantTexts } from './types';

export const MAX_HISTORY = 3;

export function replyLanguage(value: unknown): LanguageType {
  return value === 'TC' || value === 'SC' || value === 'JP' || value === 'KR' || value === 'EN' ? value : 'AUTO';
}

export function toneValue(value: unknown, fallback?: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
}

/** A pinned length may have failed. Store a usable preview and the matching ID together. */
export function historyOutput(variantTexts: VariantTexts, selected: QuickVariantId) {
  const order: QuickVariantId[] = [selected, 'DEFAULT', 'CONCISE', 'EXTENDED'];
  const selectedVariantId = order.find((id) => splitQuickReply(variantTexts[id]).email.trim());
  if (!selectedVariantId) return undefined;
  return { selectedVariantId, outputEmail: variantTexts[selectedVariantId], variantTexts };
}

/** Only read expected fields. Don't fill an unsuccessful length with another length's text. */
export function parseQuickHistory(value: unknown): QuickGenerationHistoryItem[] {
  const history: QuickGenerationHistoryItem[] = [];
  if (!Array.isArray(value)) return history;
  for (const item of value) {
    if (!item || typeof item.id !== 'string' || !item.id || !Number.isFinite(item.timestamp) ||
        typeof item.quickNotes !== 'string' || history.some(({ id }) => id === item.id)) continue;
    const selected = normalizeQuickVariantId(item.selectedVariantId);
    const texts = normalizeQuickVariantTexts(item.variantTexts);
    const output = historyOutput(texts, selected) ?? historyOutput(normalizeQuickVariantTexts(null, item.outputEmail), selected);
    if (!output) continue;
    history.push({
      id: item.id,
      timestamp: item.timestamp,
      quickNotes: item.quickNotes,
      previousEmail: typeof item.previousEmail === 'string' ? item.previousEmail : '',
      language: replyLanguage(item.language),
      directness: toneValue(item.directness),
      empathy: toneValue(item.empathy),
      ...output,
    });
    if (history.length === MAX_HISTORY) break;
  }
  return history;
}
