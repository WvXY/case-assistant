import assert from 'node:assert/strict';
import test from 'node:test';
import { auditRequestError, MAX_DRAFT_LENGTH, MAX_RULE_LENGTH, parseSkillAudit } from '@/shared/draftSkills';
import { applyFinding, createCheckRunner, factReport, type CheckResult } from './checks';
import { DEFAULT_LIBRARY, libraryCodec, listSkills, rewriteNotes, updateRule } from './library';

const rule = {
  id: 'custom-1', name: 'Closing question', instructions: 'Identify questions with no clear answer.',
  rewriteHint: 'End with one clear question.',
};
const report = { score: 0, summary: 'Needs a closing question.', findings: [], suggestions: [] };
const complete: CheckResult = { status: 'audit', report };

test('audit input rejects invalid types, blank and overlong content before requesting a model', () => {
  const valid = { ...rule, draftText: 'Can you try again?' };
  assert.equal(auditRequestError(valid), undefined);
  for (const fields of [
    { draftText: ' ' }, { draftText: 'a'.repeat(MAX_DRAFT_LENGTH + 1) }, { name: '  a' },
    { instructions: 'short' }, { instructions: 'x'.repeat(MAX_RULE_LENGTH + 1) }, { model: 'bad\nmodel' },
  ]) assert.ok(auditRequestError({ ...valid, ...fields }));
  assert.ok(auditRequestError(null));
  assert.ok(auditRequestError(JSON.parse('{"draftText":123}')));
});

test('audit output rejects incomplete reports, preserves zero and limits suggested edits', () => {
  assert.equal(parseSkillAudit(null), undefined);
  assert.equal(parseSkillAudit({ ...report, score: '0' }), undefined);
  assert.equal(parseSkillAudit({ ...report, findings: [null] }), undefined);
  assert.deepEqual(parseSkillAudit(report), report);
  const parsed = parseSkillAudit({ ...report, score: 101, suggestions: [' A ', 'A', {}, ''],
    findings: Array(7).fill({ severity: 'HIGH', issue: 'Check the ending', replacement: 'x'.repeat(1001) }),
  });
  assert.equal(parsed.score, 100);
  assert.deepEqual(parsed.suggestions, ['A']);
  assert.equal(parsed.findings.length, 5);
  assert.equal(parsed.findings[0].severity, 'high');
  assert.equal(parsed.findings[0].replacement, '');
});

test('library restores only valid unique edits and known selections; reserved skills cannot be replaced', () => {
  assert.equal(libraryCodec.parse('{broken'), undefined);
  const restored = libraryCodec.parse(JSON.stringify({
    edits: [rule, rule, null, { ...rule, id: 'customer' }, { ...rule, id: 'custom-x', instructions: false }],
    selected: ['missing', rule.id, rule.id], parallelRewrite: 'true',
  }));
  assert.deepEqual(restored, { selected: [rule.id], edits: [rule], parallelRewrite: false });
  assert.deepEqual(updateRule(restored, rule.id), DEFAULT_LIBRARY);
  assert.deepEqual(libraryCodec.parse('{"selected":[],"edits":[]}'), DEFAULT_LIBRARY);
});

test('new skills are selected, edits persist and only enabled rewrite hints are composed', () => {
  const created = updateRule(DEFAULT_LIBRARY, rule.id, rule);
  assert.ok(created.selected.includes(rule.id));
  const edited = updateRule(created, rule.id, { ...rule, rewriteHint: 'Ask once.' });
  assert.deepEqual(libraryCodec.parse(libraryCodec.serialize(edited)), edited);
  assert.equal(rewriteNotes('Keep the greeting.', edited), 'Keep the greeting.\nAsk once.');
  assert.equal(rewriteNotes('Keep the greeting.', { ...edited, selected: ['customer'] }), 'Keep the greeting.');
  const changed = updateRule(edited, 'commitments', { ...rule, id: 'commitments' });
  const reset = updateRule(changed, 'commitments');
  assert.deepEqual(listSkills(reset.edits), listSkills(edited.edits));
});

test('a failed check can be retried while an independent result is still pending', async () => {
  const events: string[] = [];
  const runner = createCheckRunner((id, state) => events.push(`${id}:${state.status}`));
  let finish: (value: CheckResult) => void;
  const pending = runner.run('slow', () => new Promise((resolve) => { finish = resolve; }));
  await runner.run('other', async () => { throw new Error('unavailable'); });
  await runner.run('other', async () => complete);
  assert.deepEqual(events, ['slow:running', 'other:running', 'other:failed', 'other:running', 'other:audit']);
  finish(complete);
  await pending;
  assert.equal(events.at(-1), 'slow:audit');
});

test('changing a persona, editing a rule or replacing a draft invalidates late responses', async () => {
  const events: string[] = [];
  const runner = createCheckRunner((id, state) => events.push(`${id}:${state.status}`));
  const old = runner.run('reader', async () => complete);
  const next = runner.run('reader', async () => { throw new Error('unavailable'); });
  await Promise.all([old, next]);
  assert.deepEqual(events, ['reader:running', 'reader:running', 'reader:failed']);
  const job = runner.run('custom', async (signal) => {
    await Promise.resolve();
    if (signal.aborted) throw new Error('cancelled');
    return complete;
  });
  runner.cancelAll();
  await job;
  assert.equal(events.at(-1), 'custom:running');
});

test('a finding edits only a unique quotation and treats replacement syntax literally', () => {
  const finding = { severity: 'medium' as const, issue: 'Be specific', excerpt: 'cost', replacement: '$&' };
  assert.equal(applyFinding('The cost.', finding), 'The $&.');
  assert.equal(applyFinding('cost or cost', finding), undefined);
  assert.equal(applyFinding('price', finding), undefined);
  assert.equal(applyFinding('cost', { ...finding, excerpt: '' }), undefined);
});

test('fact reviews skip verified items and never suggest replacing an unverified claim', () => {
  const sentence = { id: 1, originalSentence: 'Try again.', isMeaningful: true, confidence: 0, explanation: 'Check this.',
    suggestedRevision: 'Wait.', citationNumbers: [], officialDocs: [] };
  const facts = factReport({ overallScore: 50, detectedLanguage: 'EN', summary: 'Check a claim.', citedEmail: '', sentences: [
    { ...sentence, status: 'VERIFIED' }, { ...sentence, status: 'UNVERIFIED' }, { ...sentence, status: 'INACCURATE' },
  ] });
  assert.deepEqual(facts.findings.map((f) => f.replacement), ['', 'Wait.']);
});
