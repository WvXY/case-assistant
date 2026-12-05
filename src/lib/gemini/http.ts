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

  const reader = res.body?.getReader();
  if (!reader) throw new Error('No response stream available');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;
      try {
        const data = JSON.parse(trimmed.substring(6));
        if (data.error) throw new Error(data.error);
        onEvent(data);
      } catch (e: any) {
        if (e.message && !e.message.includes('Unexpected end')) throw e;
      }
    }
  }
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
    if (eventData.done && eventData.fullText) {
      finalText = cleanEmailMarkdown(eventData.fullText);
    }
  });
  return finalText;
}
