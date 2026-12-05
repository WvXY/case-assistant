import type { LanguageType } from '@/src/types';
import type { CaseLanguage as ClosingLanguageCode } from '@/shared/caseLanguage';
import { getSavedSettings, closingNoteTemplateOf } from '@/src/lib/customization';
import { withGeminiErrors } from './errors';
import { postJson, type DraftReview } from './http';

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
}

export interface ClosingCaseResult {
  closingEmail: string;
  detectedLanguage: ClosingLanguageCode;
  detectedLanguageLabel?: string;
  closingEmailEN: string;
  closingEmailJP: string;
  closingEmailTC: string;
  closingEmailSC: string;
  closingEmailKR?: string;
  closingEmailCN: string;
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
    postJson<ClosingCaseResult>('/closing-case', { ...params, closingNoteTemplate: closingNoteTemplateOf(getSavedSettings()) }, 'Failed to generate closing email & internal note.')
  );
}
