import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditSentences } from './factCheck';

test('missing sentences are not counted as a successful review', () => {
  for (const value of [undefined, [], [{}], [null]]) assert.throws(() => auditSentences(value));
});

test('verification requires a valid source and derives its domain from the URL', () => {
  const claim = { originalSentence: 'A claim.', status: 'VERIFIED', confidence: 100 };
  const [missing, invalid, valid] = auditSentences([
    claim,
    { ...claim, officialDocs: [{ url: 'https://' }] },
    { ...claim, officialDocs: [{ url: 'https://docs.example.com/manual', domain: 'wrong' }] },
  ]);
  assert.equal(missing.status, 'UNVERIFIED');
  assert.equal(invalid.confidence, 0);
  assert.equal(valid.status, 'VERIFIED');
  assert.equal(valid.officialDocs[0].domain, 'docs.example.com');
});
