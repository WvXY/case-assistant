import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withGeminiErrors } from './errors';
import { postJson, readSSEStream } from './http';

test('a 200 HTML fallback is not a valid JSON reply or a response stream', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>Private data</html>', {
    headers: { 'Content-Type': 'text/html; charset=UTF-8' },
  }));
  await assert.rejects(postJson('/test', {}, 'Failed'), /web page instead of data/);
  await assert.rejects(readSSEStream('/test', {}, () => assert.fail('unexpected event')), /web page instead of data/);
});

test('malformed JSON never exposes the source text in the error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('Private data'));
  await assert.rejects(postJson('/test', {}, 'Failed'), { message: 'The server returned unreadable data. Please try again.' });
});

test('cancellation survives the Gemini error wrapper', async () => {
  const cancelled = new DOMException('cancelled', 'AbortError');
  await assert.rejects(withGeminiErrors('test', async () => { throw cancelled; }), error => error === cancelled);
});
