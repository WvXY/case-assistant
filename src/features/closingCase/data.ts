import type { ClosingLanguageCode } from '@/src/lib/gemini';

export const CLOSING_LANGUAGES: ClosingLanguageCode[] = ['EN', 'JP', 'TC', 'SC', 'KR'];

export const LANGUAGE_META: Record<ClosingLanguageCode, { short: string; label: string }> = {
  EN: { short: 'EN', label: 'English' },
  JP: { short: 'JP', label: '日本語 (Japanese)' },
  TC: { short: 'TC', label: '繁體中文 (Traditional Chinese)' },
  SC: { short: 'SC', label: '简体中文 (Simplified Chinese)' },
  KR: { short: 'KR', label: '한국어 (Korean)' }
};

export type SampleKind = 'NORMAL_EN' | 'NORMAL_JP' | 'GHOST';

export const INSTRUCTION_CHIPS = [
  { label: 'Thank customer', text: 'Thank the customer for their patience, partnership, and collaboration throughout our investigation.' },
  { label: 'Contact if reoccurs', text: 'Let the customer know they can contact us if this issue reoccurs.' },
  { label: 'Here to help', text: 'Reassure them that we are always here and happy to help anytime.' },
  { label: 'Summarize actions', text: 'Summarize the steps already taken, separately from any recommendations.' },
];

export const SAMPLE_NORMAL_CASE_NOTES = `Customer message: Reports were showing yesterday’s totals even after a refresh.
Investigation: A paused background job prevented the reporting cache from updating. We restarted the job and refreshed the reports.
Customer reply: The totals now match the orders. You can close this case.`;

export const SAMPLE_JP_MIXED_CASE_NOTES = `Customer message: ファイルをアップロードするとタイムアウトになります。確認をお願いいたします。
[Internal notes] The upload queue was stalled. We resumed processing and verified that new uploads completed.
Customer reply: 正常にアップロードできるようになりました。ケースをクローズしてください。`;

export const SAMPLE_GHOST_CASE_NOTES = `Customer message: My dashboard occasionally returns HTTP 502 when loading a large report.
Support response on July 16: We asked for the approximate time of the last failure and whether it affected other reports.
No response to our follow-up. The issue has not been confirmed resolved.`;
