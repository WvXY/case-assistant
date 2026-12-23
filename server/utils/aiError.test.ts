import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissingApiKeyError, publicAiError } from './aiError';

test('provider details are never included in JSON or stream error messages', () => {
  const detail = 'example private request text';
  for (const status of [400, 401, 403, 404, 429, 500, 503, undefined]) {
    const err = Object.assign(new Error(detail), { status });
    assert.ok(!JSON.stringify(publicAiError(err)).includes(detail));
  }
  assert.equal(publicAiError(new MissingApiKeyError()).status, 401);
  assert.equal(publicAiError(new Error('API_KEY_INVALID: ' + detail)).status, 403);
  assert.equal(publicAiError({ status: 429 }).status, 429);
});
