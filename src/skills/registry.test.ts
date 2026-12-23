import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIALOG_SKILLS, DRAFT_SOURCES, NOTE_SOURCES, resolveWorkspace, WORKSPACE_SKILLS } from './registry';

test('each workspace and dialog has its own loadable view and an unambiguous ID', async () => {
  const skills = [...WORKSPACE_SKILLS, ...DIALOG_SKILLS];
  const ids = ['settings', 'commands', 'shortcuts', ...skills.map(skill => skill.id),
    ...WORKSPACE_SKILLS.flatMap(skill => skill.legacyIds ?? [])];
  assert.equal(new Set(ids).size, ids.length);
  const views = await Promise.all(skills.map(async skill => (await skill.load()).default));
  assert.equal(new Set(views).size, skills.length);
  for (const view of views) assert.ok(view);
  for (const skill of WORKSPACE_SKILLS) {
    assert.equal(resolveWorkspace(skill.id), skill);
    for (const alias of skill.legacyIds ?? []) assert.equal(resolveWorkspace(alias), skill);
  }
  assert.equal(resolveWorkspace('settings'), undefined);
  assert.equal(resolveWorkspace(null)?.id, 'caseUnderstander');
  assert.equal(resolveWorkspace('toString')?.id, 'caseUnderstander');
  assert.ok(DIALOG_SKILLS.some(skill => skill.id === 'time'));
});

test('existing shortcuts and new-session actions stay attached to the same tools', () => {
  const original = ['caseUnderstander', 'quickReply', 'draftRewriter', 'chatSupport', 'closingCase', 'escalation', 'templates', 'factChecker'];
  original.forEach((id, i) => assert.equal(WORKSPACE_SKILLS.find(skill => skill.key === i + 1)?.id, id));
  assert.deepEqual(WORKSPACE_SKILLS.filter(skill => skill.newSession).map(skill => [skill.id, skill.newSession.label]), [
    ['quickReply', 'New draft'], ['chatSupport', 'New chat'],
  ]);
});

test('import menus expose only shared drafts and notes and keep internal notes out of replies', () => {
  assert.deepEqual(NOTE_SOURCES.map(source => source.key), [
    'tsr_quick_prev_email', 'tsr_quick_notes', 'escalation_raw_notes', 'tsr_closing_instructions',
  ]);
  assert.deepEqual(DRAFT_SOURCES.map(source => source.value), ['quickReply', 'rewriter', 'closing']);
  const [quick, rewrite, closing] = DRAFT_SOURCES;
  const data = new Map([
    ['tsr_quick_history', JSON.stringify([{ outputEmail: 'Hello\n\n+++INT+++\nInternal only' }])],
    ['tsr_quick_notes', 'Fallback notes'], ['draft_rewriter_text', 'Draft'], ['case_assistant_closing_email', 'Closing email'],
  ]);
  const store = { getItem: (key: string) => data.get(key) ?? null };
  assert.equal(quick.read(store), 'Hello');
  data.set('tsr_quick_history', 'invalid JSON');
  assert.equal(quick.read(store), 'Fallback notes');
  assert.equal(rewrite.read(store), 'Draft');
  assert.equal(closing.read(store), 'Closing email');
});
