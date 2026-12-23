import test from 'node:test';
import assert from 'node:assert/strict';
import { generateQuickEmailVariantsStream } from '@/src/lib/gemini/quickEmail';
import { DEFAULT_MODEL } from '@/src/lib/models';

function response(...events: unknown[]) {
  return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(''));
}

test('a failed connection does not prevent independent previews, completion or review', async (t) => {
  const requests = [];
  const finished: string[] = [];
  const failed: string[] = [];
  const previews: string[] = [];
  const reviews: string[] = [];
  const review = { changes: ['Check wording'], missing: [], failed: false };
  let finishLast!: (res: Response) => void;
  let firstReady!: () => void;
  const ready = new Promise<void>((resolve) => { firstReady = resolve; });
  const pending = new Promise<Response>((resolve) => { finishLast = resolve; });
  t.mock.method(globalThis, 'fetch', async (_path: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    requests.push(body);
    const { variantId } = body;
    if (variantId === 'DEFAULT') return response({ variantId, text: 'Partial' });
    if (variantId === 'EXTENDED') return pending;
    return response(
      { variantId: 'EXTENDED', text: 'Wrong stream' },
      { variantId, text: 'Preview' },
      { variantId, text: '**Ready**', review },
      { done: true, variants: [{ id: variantId, fullText: '**Ready**' }] },
    );
  });
  const running = generateQuickEmailVariantsStream({
    quickNotes: 'Report progress', directness: 0, empathy: 86, internalNoteTemplate: 'Summary',
    onVariantChunk: (id, text) => previews.push(`${id}:${text}`),
    onVariantReview: (id) => reviews.push(id),
    onVariantError: (id) => failed.push(id),
    onVariantComplete: ({ id }) => { finished.push(id); firstReady(); },
  });
  await ready;
  assert.equal(requests.length, 3);
  assert.ok(requests.every((r) => r.directness === 0 && r.empathy === 86 && r.model === DEFAULT_MODEL && r.internalNoteTemplate === 'Summary'));
  assert.deepEqual(finished, ['CONCISE']);
  assert.deepEqual(reviews, ['CONCISE']);
  assert.ok(previews.includes('CONCISE:Ready'));
  assert.ok(!previews.includes('EXTENDED:Wrong stream'));
  finishLast(response({ done: true, variants: [{ id: 'EXTENDED', fullText: 'More detail' }] }));
  const results = await running;
  assert.deepEqual(finished, ['CONCISE', 'EXTENDED']);
  assert.deepEqual(results.map((r) => r.fullText), ['Ready', 'More detail']);
  assert.deepEqual(results[0].review, review);
  assert.ok(results.every((r) => r.directness === 0 && r.empathy === 86));
  assert.deepEqual(failed, ['DEFAULT']);
});

test('retry requests only the chosen length and never commits preview text as a finished draft', async (t) => {
  const requested: string[] = [];
  const events: unknown[][] = [
    [{ variantId: 'CONCISE', variantError: 'Please try again.' }, { done: true, variants: [] }],
    [{ done: true, variants: [{ id: 'CONCISE', fullText: '  ' }] }],
    [{ done: true, variants: [{ id: 'EXTENDED', fullText: 'Wrong reply' }] }],
    [{ done: true, variants: [{ id: 'CONCISE', fullText: 'Complete' }] }],
  ];
  t.mock.method(globalThis, 'fetch', async (_path: string, init: RequestInit) => {
    const { variantId } = JSON.parse(String(init.body));
    requested.push(variantId);
    return response({ variantId, text: 'Preview' }, ...events.shift()!);
  });
  const failed: string[] = [];
  const retry = () => generateQuickEmailVariantsStream({
    quickNotes: 'Report progress', variantId: 'CONCISE', onVariantChunk: () => {},
    onVariantError: (id) => failed.push(id),
  });
  await assert.rejects(retry(), /Please try again/);
  await assert.rejects(retry());
  await assert.rejects(retry());
  assert.equal((await retry())[0].fullText, 'Complete');
  assert.deepEqual(requested, Array(4).fill('CONCISE'));
  assert.deepEqual(failed, Array(3).fill('CONCISE'));
});
