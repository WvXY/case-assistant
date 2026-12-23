import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyQuickVariantTexts } from '@/shared/quickReplyVariants';
import { INTERNAL_NOTE_MARKER } from '@/shared/noteTemplates';
import { historyOutput, parseQuickHistory } from './history';
import { createSession, matchesInputs, updateReply } from './session';
import { joinInternalNote, splitInternalNote } from './types';

const saved = { id: 'sample', timestamp: 1, quickNotes: 'Give an update', language: 'EN' };

test('a damaged or stale history entry does not break restoration or duplicate a missing reply', () => {
  const history = parseQuickHistory([
    42, null, { ...saved, outputEmail: {} }, { ...saved, outputEmail: '   ' },
    { ...saved, variantTexts: { DIRECT: 'Brief', BALANCED: 1, EMPATHETIC: 'Detailed' },
      selectedVariantId: 'EMPATHETIC', outputEmail: 'Obsolete', previousEmail: true, empathy: 110 },
    { ...saved, id: 'another', selectedVariantId: 'LONG', variantTexts: { SHORT: 'Only one' } },
    { ...saved, id: 'older', outputEmail: 'One legacy email', language: 'UNKNOWN' },
    { ...saved, id: 'last', outputEmail: 'Earlier' },
  ]);
  assert.equal(history.length, 3);
  assert.equal(history[0].selectedVariantId, 'EXTENDED');
  assert.equal(history[0].outputEmail, 'Detailed');
  assert.equal(history[0].variantTexts.DEFAULT, '');
  assert.equal(history[0].previousEmail, '');
  assert.equal(history[0].empathy, 100);
  assert.equal(history[1].selectedVariantId, 'CONCISE');
  assert.equal(history[1].outputEmail, 'Only one');
  assert.equal(history[2].variantTexts.EXTENDED, 'One legacy email');
  assert.equal(history[2].language, 'AUTO');
  assert.equal(createSession('DEFAULT', history[0]).replies.DEFAULT.status, 'idle');
});

test('choose a usable preview when the selected stream failed; never save an empty batch', () => {
  assert.equal(historyOutput(createEmptyQuickVariantTexts(), 'EXTENDED'), undefined);
  assert.equal(historyOutput({ ...createEmptyQuickVariantTexts(), DEFAULT: joinInternalNote('', 'Private') }, 'DEFAULT'), undefined);
  const item = historyOutput({ CONCISE: ' ', DEFAULT: '', EXTENDED: 'Success' }, 'DEFAULT');
  assert.equal(item?.selectedVariantId, 'EXTENDED');
  assert.equal(item?.outputEmail, 'Success');
});

test('first output is shown until pinned; losing a preview falls back without losing other reviews', () => {
  const first = updateReply(createSession('DEFAULT'), 'CONCISE', { status: 'running', text: 'Writing' });
  const second = updateReply(first, 'EXTENDED', { status: 'done', text: 'Ready', review: { changes: [], missing: ['Details'] } });
  assert.equal(second.selected, 'CONCISE');
  const failed = updateReply(second, 'CONCISE', { status: 'error', error: 'Failed', text: '' });
  assert.equal(failed.selected, 'EXTENDED');
  assert.deepEqual(failed.replies.EXTENDED.review?.missing, ['Details']);
  const pinned = updateReply({ ...second, pinned: true, selected: 'DEFAULT' }, 'CONCISE', { status: 'done', text: 'Done' });
  assert.equal(pinned.selected, 'DEFAULT');
  assert.equal(pinned.replies.DEFAULT.text, '');
});

test('changed input or tone must not be mixed with restored versions on retry', () => {
  const inputs = { quickNotes: 'A', previousEmail: '', language: 'EN' as const, directness: 0, empathy: 80 };
  assert.ok(matchesInputs(inputs, { ...inputs }));
  assert.ok(!matchesInputs(inputs, { ...inputs, quickNotes: 'B' }));
  assert.ok(!matchesInputs(inputs, { ...inputs, directness: 50 }));
  assert.ok(!matchesInputs(inputs, { ...inputs, language: 'AUTO' }));
});

test('edits keep trailing spaces and the note boundary, even after replacing the note', () => {
  const body = 'Please check this. \n';
  const joined = joinInternalNote(body, 'Follow up');
  assert.deepEqual(splitInternalNote(joined), { email: body, note: `${INTERNAL_NOTE_MARKER}\nFollow up` });
  assert.equal(joinInternalNote(body, splitInternalNote(joined).note), joined);
  assert.equal(splitInternalNote(joinInternalNote('', 'Internal only')).email, '');
  assert.equal(splitInternalNote('Hello\n\n===INTERNAL NOTE===\nTeam only').email, 'Hello');
});
