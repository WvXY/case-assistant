import { DEFAULT_MODEL } from '@/src/lib/models';
import { withGeminiErrors } from './errors';
import { postJson } from './http';

export interface AiWritingIssue {
  type: string;
  text: string;
  severity: 'high' | 'medium' | 'low';
  suggestion?: string;
}

export interface AiWritingReport {
  skipped: boolean;
  reason?: string;
  score: number;
  label: string;
  issues: AiWritingIssue[];
}

/** Runs the local AI-writing pattern detector. Errors are not remapped so callers can ignore aborts. */
export function checkAiWritingApi(text: string, signal?: AbortSignal): Promise<AiWritingReport> {
  return postJson<AiWritingReport>('/ai-writing-check', { text }, 'AI-pattern check failed', signal);
}

export interface HumanizeResult {
  text: string;
  before: AiWritingReport;
  after: AiWritingReport;
}

export function humanizeTextApi(text: string, model: string = DEFAULT_MODEL): Promise<HumanizeResult> {
  return withGeminiErrors('humanizeTextApi', () =>
    postJson<HumanizeResult>('/humanize', { text, model }, 'Failed to remove AI patterns')
  );
}
