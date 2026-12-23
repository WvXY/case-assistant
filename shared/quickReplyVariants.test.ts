import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUICK_VARIANTS_CONFIG, createEmptyQuickVariantTexts, formatReplyLengthMetric,
  normalizeQuickVariantId, normalizeQuickVariantTexts, splitQuickReply,
} from './quickReplyVariants';

test('the three levels vary by explanation, without tone adjustments or quotas', () => {
  assert.deepEqual(QUICK_VARIANTS_CONFIG.map(({ id, label }) => [id, label]), [
    ['CONCISE', 'Concise'], ['DEFAULT', 'Default'], ['EXTENDED', 'Extended'],
  ]);
  for (const variant of QUICK_VARIANTS_CONFIG) {
    assert.ok(variant.lengthDirective && variant.tagline);
    assert.doesNotMatch(variant.lengthDirective, /\d+\s*(words|sentences|lines|paragraphs)/i);
    assert.ok(!('directness' in variant) && !('empathy' in variant));
  }
});

test('old and current selections and draft keys resolve to the same lengths', () => {
  const expected = { CONCISE: 'Brief', DEFAULT: 'Normal', EXTENDED: 'Full' };
  for (const ids of [['SHORT', 'MEDIUM', 'LONG'], ['DIRECT', 'BALANCED', 'EMPATHETIC'], Object.keys(expected)]) {
    assert.deepEqual(ids.map(normalizeQuickVariantId), Object.keys(expected));
    const [a, b, c] = ids;
    assert.deepEqual(normalizeQuickVariantTexts({ [a]: 'Brief', [b]: 'Normal', [c]: 'Full' }), expected);
  }
  for (const invalid of ['OTHER', undefined, null, {}]) assert.equal(normalizeQuickVariantId(invalid), 'DEFAULT');
  assert.deepEqual(normalizeQuickVariantTexts({ CONCISE: 'Brief', SHORT: 'Old', DEFAULT: 2, BALANCED: 'Normal', LONG: ' ' }, 'Full'), expected);
  assert.deepEqual(normalizeQuickVariantTexts(null, 'Saved'), { CONCISE: 'Saved', DEFAULT: 'Saved', EXTENDED: 'Saved' });
  assert.deepEqual(normalizeQuickVariantTexts({ EXTRA: 1 }), createEmptyQuickVariantTexts());
});

test('length counts words or non-space characters for CJK-heavy replies, including supplementary characters', () => {
  assert.equal(formatReplyLengthMetric(' \n\t'), '0 words');
  assert.equal(formatReplyLengthMetric('Done.'), '1 word');
  assert.equal(formatReplyLengthMetric('  Ready\nto  go. '), '3 words');
  assert.equal(formatReplyLengthMetric('Check the label 文 here.'), '5 words');
  assert.equal(formatReplyLengthMetric('您好，\n 收到。'), '6 chars');
  assert.equal(formatReplyLengthMetric('かな カナ'), '4 chars');
  assert.equal(formatReplyLengthMetric('완료  ✅'), '3 chars');
  assert.equal(formatReplyLengthMetric('𠮷'), '1 char');
});

test('all supported case note boundaries are excluded from email handoffs', () => {
  for (const marker of ['+++INT+++', '===INTERNAL NOTE===', '___Closing Note___']) {
    const { email, note } = splitQuickReply(`Customer text\n\n${marker}\nStaff only`);
    assert.equal(email, 'Customer text');
    assert.ok(note.endsWith('Staff only'));
  }
});
