import assert from 'node:assert/strict';
import test from 'node:test';
import { CASE_LANGUAGES } from '@/shared/caseLanguage';
import { EMAIL_STAGES, TEMPLATE_LIMITS, parseEmailTemplates, parseTemplateSuggestions } from '@/shared/emailTemplates';
import { applySuggestions, fillEmail, restoreStarters } from './library';
import { EMAIL_STARTERS } from './starters';

const original = { ...EMAIL_STARTERS[0], body: '{{Topic}} and {{Topic}}\n{{Signature}}' };
const second = EMAIL_STARTERS[1];
const change = { id: original.id, title: 'Revised', body: '{{Topic}} / {{Topic}}\n{{Signature}}', summary: 'Shorter.' };

test('all language and stage combinations have valid fillable starters and a signature', () => {
  assert.deepEqual(parseEmailTemplates(EMAIL_STARTERS), EMAIL_STARTERS);
  for (const language of CASE_LANGUAGES) {
    for (const stage of EMAIL_STAGES) {
      const starter = EMAIL_STARTERS.find(t => t.language === language && t.stage === stage);
      assert.ok(starter);
      const { fields, body } = fillEmail(starter, { names: { EN: 'Sender' }, teamName: 'Team' }, new Map());
      assert.ok(fields.includes('Customer'));
      assert.ok(body.endsWith('Sender\nTeam'));
    }
  }
});

test('localized signatures use the template language and fall back without repeating the team', () => {
  const template = { ...original, language: 'JP' as const, body: '{{Agent}} / {{Team}}\n{{Signature}}' };
  const settings = { names: { JP: ' 担当者 ', EN: 'Sender' }, teamName: 'Team' };
  assert.match(fillEmail(template, settings, new Map()).body, /^担当者 \/ Team\n.+\n担当者\nTeam$/);
  const fallback = fillEmail({ ...template, body: '{{Signature}}' }, { names: {}, teamName: 'Team' }, new Map());
  assert.equal(fallback.body.split('Team').length, 2);
  assert.deepEqual(fallback.fields, []);
});

test('substitution deduplicates fields and never interprets user text as syntax', () => {
  const template = { ...original, body: '{{Topic}} / <Topic> / {内容} / {{ constructor }}' };
  const value = '$& {{Signature}}';
  const result = fillEmail(template, { names: {} }, new Map([['Topic', value], ['内容', '  ']]));
  assert.deepEqual(result.fields, ['Topic', '内容', 'constructor']);
  assert.equal(result.body, `${value} / ${value} / {内容} / {{ constructor }}`);
});

test('library validation permits empty libraries but rejects invalid data and duplicate IDs', () => {
  assert.deepEqual(parseEmailTemplates([]), []);
  for (const invalid of [null, {}, [null], [original, original], [{ ...original, language: 'AUTO' }],
    [{ ...original, stage: 'other' }], [{ ...original, title: ' ' }], [{ ...original, body: 'x'.repeat(TEMPLATE_LIMITS.body + 1) }]]) {
    assert.equal(parseEmailTemplates(invalid), null);
  }
  assert.deepEqual(parseEmailTemplates([{ ...original, preview: 'temporary' }]), [original]);
});

test('reset restores edited and deleted starters, keeping custom templates', () => {
  const custom = { ...original, id: 'custom' };
  assert.deepEqual(restoreStarters([custom, original]), [custom, ...EMAIL_STARTERS]);
});

test('reject partial batches, duplicate or unknown IDs and altered placeholder counts', () => {
  assert.equal(parseTemplateSuggestions([change], [original, second]), null);
  assert.equal(parseTemplateSuggestions([change, change], [original, second]), null);
  for (const invalid of [null, { ...change, id: second.id }, { ...change, summary: {} },
    { ...change, body: '{{Topic}}\n{{Signature}}' }, { ...change, body: '{{Topic}} {{Other}} {{Signature}}' },
    { ...change, body: '{{Topic}} {{Topic}} {{Signature}} {{Extra}}' }]) {
    assert.equal(parseTemplateSuggestions([invalid], [original]), null);
  }
});

test('review maps by ID, ignores arbitrary model properties, and applies only explicit approvals', () => {
  const library = [original, second];
  const suggestions = parseTemplateSuggestions([{ ...second, summary: 'Unchanged.' }, { ...change, stage: 'CLOSE' }], library);
  assert.ok(suggestions);
  assert.deepEqual(applySuggestions(library, []), library);
  const revised = applySuggestions(library, [suggestions[1]]);
  assert.deepEqual(revised[0], { ...original, title: change.title, body: change.body });
  assert.equal(revised[1], second);
  assert.notEqual(original.body, change.body);
});
