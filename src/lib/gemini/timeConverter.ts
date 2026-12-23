import { DEFAULT_MODEL } from '@/src/lib/models';
import type { TimePreview } from '@/shared/timeConverter';
import { postJson } from './http';

export function convertTimeApi(text: string, targetTimezone: string, model = DEFAULT_MODEL, signal?: AbortSignal) {
  return postJson<TimePreview>('/convert-time', { text, targetTimezone, model }, 'Could not convert times.', signal);
}
