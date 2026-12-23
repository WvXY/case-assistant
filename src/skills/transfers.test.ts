import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTransfers } from './transfers';

function setup(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const errors: string[] = [];
  const visits: { id: string; stored: Record<string, string> }[] = [];
  const transfers = createTransfers(
    id => visits.push({ id, stored: Object.fromEntries(data) }),
    message => errors.push(message),
    { setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) },
  );
  return { data, errors, visits, ...transfers };
}

test('handoffs populate and reveal only the destination before navigation', () => {
  const { onTransferToQuickReply, onTransferToDraftRewriter, errors, visits } = setup({
    tsr_quick_minimized_panel: 'right', draft_rewriter_minimized_panel: 'left', draft_rewriter_text: 'old',
  });
  onTransferToQuickReply('Original', 'Notes');
  onTransferToDraftRewriter('New draft');
  assert.deepEqual(errors, []);
  assert.deepEqual(visits, [
    { id: 'quickReply', stored: {
      tsr_quick_prev_email: 'Original', tsr_quick_notes: 'Notes', draft_rewriter_minimized_panel: 'left', draft_rewriter_text: 'old',
    } },
    { id: 'draftRewriter', stored: { tsr_quick_prev_email: 'Original', tsr_quick_notes: 'Notes', draft_rewriter_text: 'New draft' } },
  ]);
});

test('Fact Checker clears stale results and honors the auto-run choice', () => {
  const { onTransferToFactChecker, visits } = setup({ tsr_factcheck_result: 'stale', tsr_fact_minimized_panel: 'left' });
  onTransferToFactChecker('First');
  onTransferToFactChecker('Second', false);
  assert.deepEqual(visits, [
    { id: 'factChecker', stored: { tsr_factcheck_input: 'First', tsr_factcheck_pending_autorun: 'true' } },
    { id: 'factChecker', stored: { tsr_factcheck_input: 'Second' } },
  ]);
});

test('invalid or blocked transfers report an error without switching tools', () => {
  const { onTransferToFactChecker, visits, errors, data } = setup({ tsr_factcheck_input: 'Keep this' });
  onTransferToFactChecker('  ');
  assert.equal(data.get('tsr_factcheck_input'), 'Keep this');
  assert.equal(visits.length, 0);
  assert.match(errors[0], /No text/);

  const blocked = createTransfers(() => assert.fail('must not navigate'), message => errors.push(message), {
    setItem: () => { throw new Error('storage unavailable'); }, removeItem: () => {},
  });
  blocked.onTransferToDraftRewriter('New text');
  assert.match(errors[1], /browser storage/);
});
