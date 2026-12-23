import type { LanguageType } from '@/src/types';
import type { CaseLanguage as ClosingLanguageCode } from '@/shared/caseLanguage';
import { splitQuickReply } from '@/shared/quickReplyVariants';
import { getSavedSettings, closingNoteTemplateOf } from '@/src/lib/customization';
import { withGeminiErrors } from './errors';
import { postJson, streamCleanText, type DraftReview } from './http';

export type { ClosingLanguageCode };
export type ClosingLanguageOption = 'AUTO' | ClosingLanguageCode;
export type ClosingType = 'NORMAL' | 'GHOST';

export interface ClosingCaseParams {
  caseNotes: string;
  closingType: ClosingType;
  customerLanguage?: ClosingLanguageOption;
  agentName?: string;
  userNamesByLanguage?: Partial<Record<LanguageType, string>>;
  lastContactDate?: string;
  instructions?: string;
  model?: string;
  directness?: number;
  empathy?: number;
  liability?: number;
}

export interface ClosingCaseResult {
  closingEmail: string;
  detectedLanguage: ClosingLanguageCode;
  detectedLanguageLabel?: string;
  internalClosingNote: string;
  ticketSummary: string;
  impactedService: string;
  issueSolved: string;
  workPerformed: string;
  documentation: string;
  closingType: ClosingType;
  /** Per language: what the check against the case notes corrected, and what it found missing. */
  reviews?: Partial<Record<ClosingLanguageCode, DraftReview>>;
}

export function generateClosingCaseApi(params: ClosingCaseParams): Promise<ClosingCaseResult> {
  return withGeminiErrors('generateClosingCaseApi', () =>
    postJson<ClosingCaseResult>('/closing-case', { ...params, singleLanguage: true, closingNoteTemplate: closingNoteTemplateOf(getSavedSettings()) }, 'Failed to generate closing email & internal note.')
  );
}

export function streamClosingEmail(params: ClosingCaseParams, onChunk: (text: string) => void, onReview: (review: DraftReview) => void) {
  return withGeminiErrors('streamClosingEmail', () => streamCleanText('/closing-case/email-stream', params, text => onChunk(splitQuickReply(text).email), onReview));
}
