import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiFetch } from './apiKey';
import { encodeProductsHeader } from './products';
import { readProducts } from '../../server/productContext';
import { analyzeDraftForRewrite } from './gemini/draftRewrite';

test('only model requests get product context, and local checks need no key', async t => {
  const requests: RequestInit[] = [];
  t.mock.method(globalThis, 'fetch', async (_input: string, request: RequestInit) => {
    requests.push(request);
    return new Response('{}');
  });
  for (const path of ['ai-writing-check', 'verify-key', 'understand-case']) {
    await apiFetch(`/api/gemini/${path}`, {}, 'test-value');
  }
  const headers = requests.map(req => new Headers(req.headers));
  assert.equal(headers[0].has('X-Gemini-Api-Key'), false);
  assert.equal(headers[0].has('X-Support-Products'), false);
  assert.equal(headers[1].get('X-Gemini-Api-Key'), 'test-value');
  assert.equal(headers[1].has('X-Support-Products'), false);
  assert.equal(headers[2].get('X-Gemini-Api-Key'), 'test-value');
  assert.equal(headers[2].has('X-Support-Products'), true);
  assert.ok(requests.every(r => r.redirect === 'error'));
});

test('a failed customer review never returns fabricated scores', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 502 }));
  await assert.rejects(analyzeDraftForRewrite('A short note.'), /502/);
});

test('large multilingual product lists retain names and fit the request header budget', () => {
  const products = Array.from({ length: 20 }, (_, i) => ({ id: `${i}`, name: `${i}製品`, docsUrl: '文'.repeat(280), description: '本'.repeat(280) }));
  const header = encodeProductsHeader(products);
  assert.ok(header.length < 11_000);
  assert.deepEqual(readProducts({ get: () => header }).map(p => p.name), products.map(p => p.name));
});
