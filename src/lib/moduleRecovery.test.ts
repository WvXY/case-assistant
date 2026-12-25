import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldRetryModuleLoad } from './moduleRecovery';

const fresh = { onLine: true, userActivation: { hasBeenActive: false, isActive: false } };
const missing = new TypeError('Failed to fetch dynamically imported module: /assets/old.js');

test('retry a failed module download on first load, not a module execution error', () => {
  assert.equal(shouldRetryModuleLoad(missing, 'navigate', fresh), true);
  assert.equal(shouldRetryModuleLoad(new TypeError('Importing a module script failed.'), 'navigate', fresh), true);
  assert.equal(shouldRetryModuleLoad(new TypeError('Cannot read properties of undefined'), 'navigate', fresh), false);
});

test('never loop, interrupt a user, or automatically reload an offline tab', () => {
  for (const type of ['reload', 'back_forward', undefined] as const) {
    assert.equal(shouldRetryModuleLoad(missing, type, fresh), false);
  }
  assert.equal(shouldRetryModuleLoad(missing, 'navigate', { ...fresh, onLine: false }), false);
  const interacted = { hasBeenActive: true, isActive: false };
  assert.equal(shouldRetryModuleLoad(missing, 'navigate', { ...fresh, userActivation: interacted }), false);
});
