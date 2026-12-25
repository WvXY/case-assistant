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

/** A proxy or SPA fallback can return an HTML page with a successful status. */
async function checkResponse(res: Response, failureMessage: string) {
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const detail = typeof data?.error === 'string' && data.error.trim();
    throw new Error(detail || `HTTP ${res.status}: ${failureMessage}`);
  }
  if (/^text\/html\b/i.test(res.headers.get('content-type') ?? '')) {
    await res.body?.cancel().catch(() => {});
    throw new Error('The server returned a web page instead of data. Reload the page and try again.');
  }
}

/** POSTs JSON to /api/gemini/<path> and returns the parsed JSON response. */
export async function postJson<T>(path: string, body: unknown, failureMessage: string, signal?: AbortSignal): Promise<T> {
  const res = await apiFetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  await checkResponse(res, failureMessage);
  try {
    return await res.json();
  } catch (error) {
    // JSON parse exceptions can contain private fragments of the response.
    if (error instanceof SyntaxError) throw new Error('The server returned unreadable data. Please try again.');
    throw error;
  }
}

/** POSTs JSON to a server-sent-events endpoint and calls onEvent for each `data:` payload. */
export async function readSSEStream(path: string, body: unknown, onEvent: (eventData: any) => void) {
  const res = await apiFetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  await checkResponse(res, 'API request failed');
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
