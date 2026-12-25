import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FactCheckResult } from '@/src/lib/gemini/factCheck';
import { FactChecker } from './FactChecker';
import { STORAGE } from './skill';

const sentence: FactCheckResult['sentences'][number] = {
  id: 1, originalSentence: 'Test draft', isMeaningful: true, status: 'VERIFIED', confidence: 95,
  explanation: 'Confirmed', suggestedRevision: 'Test draft', citationNumbers: [1],
  officialDocs: [{ refIndex: 1, url: 'https://example.org/', title: 'Reference', domain: 'example.org', snippet: 'Example' }],
};
const result: FactCheckResult = {
  summary: 'Saved audit', citedEmail: 'Test draft [1]', detectedLanguage: 'English', overallScore: 100,
  sentences: [sentence],
};

test('restoring Fact Checker keeps the draft even if the saved audit or bookmarks are damaged', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const saved = new Map([[STORAGE.input, 'Test draft'], ['tsr_saved_official_docs', '[null]']]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: (key: string) => saved.get(key) ?? null },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  function render(audit: unknown) {
    saved.set(STORAGE.result, JSON.stringify(audit));
    return renderToStaticMarkup(createElement(FactChecker, { selectedModel: 'test' }));
  }
  for (const sentences of [undefined, {}, [null], [{ ...sentence, officialDocs: [null] }]]) {
    const html = render({ ...result, sentences });
    assert.match(html, /Test draft/);
    assert.match(html, /Findings will appear here/);
    assert.doesNotMatch(html, /Saved audit/);
  }
  assert.match(render(result), /Saved audit/);
});
