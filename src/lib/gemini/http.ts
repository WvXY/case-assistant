import { consumeStream } from './stream';
import { apiFetch } from '@/src/lib/apiKey';
import { cleanEmailMarkdown } from './textFormat';

/** Result of the server's check of a draft against the material it was written from. */
export interface DraftReview {
  changes: string[];
  missing: string[];
  failed?: boolean;
}

const API_BASE = '/api/gemini';

/** POSTs JSON to /api/gemini/<path> and returns the parsed JSON response. */
export async function postJson<T>(path: string, body: unknown, failureMessage: string, signal?: AbortSignal): Promise<T> {
  const res = await apiFetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `HTTP ${res.status}: ${failureMessage}`);
  }
  return res.json();
}

/** POSTs JSON to a server-sent-events endpoint and calls onEvent for each `data:` payload. */
export async function readSSEStream(path: string, body: unknown, onEvent: (eventData: any) => void) {
  const res = await apiFetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || 'API request failed');
  }

  if (!res.body) throw new Error('No response stream available');
  await consumeStream(res.body, onEvent);
}

/**
 * Streams a single text reply. Each `{ text }` event carries the full text so far;
 * the final `{ done, fullText }` event carries the finished text. Output is cleaned of Markdown.
 */
export async function streamCleanText(path: string, body: unknown, onChunk: (text: string) => void, onReview?: (review: DraftReview) => void): Promise<string> {
  let finalText = '';
  await readSSEStream(path, body, (eventData) => {
    if (eventData.text) {
      finalText = cleanEmailMarkdown(eventData.text);
      onChunk(finalText);
    }
    if (eventData.review) onReview?.(eventData.review);
    if (eventData.done) {
      if (typeof eventData.fullText !== 'string' || !eventData.fullText.trim()) throw new Error('No complete reply was received.');
      finalText = cleanEmailMarkdown(eventData.fullText);
    }
  });
  return finalText;
}
