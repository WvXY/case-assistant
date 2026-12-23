import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildClosingCasePrompt, closingSource, type ClosingInput } from './closingCasePrompt';

const input: ClosingInput = {
  caseNotes: 'Checkout timed out.', closingType: 'GHOST', agentName: '', userNamesByLanguage: {},
  lastContactDate: 'Monday', instructions: '',
};

test('a no-response closure does not invent resolution, policy or feedback deadlines', () => {
  const prompt = buildClosingCasePrompt(input, 'JP', true);
  assert.match(prompt, /Use JP\./);
  assert.match(prompt, /Last contact: Monday/);
  assert.match(closingSource(input), /Resolution is not confirmed/);
  assert.doesNotMatch(prompt, /15.day|15 天|15日|15일|questionnaire will be sent/i);
  assert.doesNotMatch(prompt, /closingEmailEN/);
});

test('explicit closing instructions are preserved for writing and review', () => {
  const options = { ...input, instructions: 'Offer a follow-up within 3 days.' };
  assert.ok(closingSource(options).includes(options.instructions));
  assert.match(buildClosingCasePrompt(options, 'AUTO', false), /closingEmailKR/);
});
