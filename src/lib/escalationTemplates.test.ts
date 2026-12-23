import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadTemplates } from './escalationTemplates';

test('migration adds handovers and urgent consults once without restoring removed defaults', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const saved = [{ id: 'builtin-consult', name: 'Edited', body: 'Case:' }, { id: 'custom', name: 'Other', body: 'Notes:' }];
  const data = new Map([['escalation_templates_v2', JSON.stringify(saved)]]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const list = loadTemplates();
  assert.deepEqual(list.slice(0, 2), saved);
  assert.deepEqual(list.slice(2).map(t => t.id), ['builtin-handover', 'builtin-urgent']);
  data.set('escalation_templates_v3', JSON.stringify(saved));
  assert.deepEqual(loadTemplates(), saved);
});
