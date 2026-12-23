import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterCommands, normalizeWorkspaceModule, WORKSPACE_MODULES } from './workspaceNavigation';
import { clearCaseData, hasCaseData } from './localData';

test('every module has a unique shortcut and survives reload, including legacy selections', () => {
  assert.equal(new Set(WORKSPACE_MODULES.map(m => m.key)).size, WORKSPACE_MODULES.length);
  for (const { id } of WORKSPACE_MODULES) assert.equal(normalizeWorkspaceModule(id), id);
  assert.equal(normalizeWorkspaceModule('settings'), 'settings');
  assert.equal(normalizeWorkspaceModule('consult'), 'escalation');
  assert.equal(normalizeWorkspaceModule('unknown'), 'caseUnderstander');
});

test('palette matches all tokens and prefers a name match', () => {
  assert.equal(filterCommands(WORKSPACE_MODULES, ' TEMPLATE email ')[0].id, 'templates');
  assert.equal(filterCommands(WORKSPACE_MODULES, 'email')[0].id, 'templates');
  assert.equal(filterCommands(WORKSPACE_MODULES, 'root timeline')[0].id, 'caseUnderstander');
  assert.equal(filterCommands(WORKSPACE_MODULES, 'unknown').length, 0);
});

test('reset clears new and legacy data but leaves unrelated origin data alone', () => {
  const keys = ['other', 'tsr_quick_notes', 'case_assistant_setting', 'draft_rewriter_text', 'escalation_templates_v2', 'escalation_other'];
  clearCaseData({
    get length() { return keys.length; }, key: i => keys[i], removeItem: key => keys.splice(keys.indexOf(key), 1),
  });
  assert.deepEqual(keys, ['other', 'escalation_other']);
});

test('only a browser with no Case Assistant data counts as new', () => {
  const has = (...keys: string[]) => hasCaseData({ length: keys.length, key: i => keys[i] });
  assert.equal(has(), false);
  assert.equal(has('other', 'escalation_other'), false);
  assert.equal(has('other', 'tsr_active_module'), true);
});
