import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { actionFailure, classifyFailure, recoveryAdvice } from '@/src/lib/appErrors';
import { ErrorBoundary, type ErrorBoundaryProps } from './ErrorBoundary';

// Server rendering doesn't invoke error boundaries; drive their catch lifecycle explicitly.
function caught(error: unknown, props: Partial<ErrorBoundaryProps> = {}) {
  const boundary = new ErrorBoundary({ children: 'Workspace', ...props });
  boundary.state = ErrorBoundary.getDerivedStateFromError(error);
  boundary.componentDidCatch();
  return renderToStaticMarkup(boundary.render());
}

test('a rejected module needs a page reload, not a remount of the same lazy component', () => {
  const error = new TypeError('Failed to fetch dynamically imported module: /assets/private-value.js');
  const html = caught(error, { toolName: 'Quick Reply' });
  assert.match(html, /Quick Reply could not load/);
  assert.match(html, /Ctrl\+Shift\+R/);
  assert.match(html, /Reload page/);
  assert.doesNotMatch(html, /private-value|Try again/);
  assert.equal(classifyFailure(error, false), 'offline');
  assert.equal(classifyFailure(new Error('Failed to load module script: MIME type text\/html')), 'module');
  assert.equal(classifyFailure(new Error('Unable to preload CSS for /assets/style.css')), 'module');
});

test('unexpected exceptions offer retry without disclosing the thrown value', () => {
  for (const value of [null, 'private-value', new Error('private-value'), { message: 'private-value' }]) {
    const html = caught(value);
    assert.match(html, /Case Assistant could not load/);
    assert.match(html, /Try again<\/button>/);
    assert.doesNotMatch(html, /private-value/);
  }
});

test('a dialog failure dismisses just the dialog with safe recovery advice', () => {
  const advice: string[] = [];
  assert.equal(caught(new Error('private-value'), { onDismissError: message => advice.push(message) }), '');
  assert.deepEqual(advice, [recoveryAdvice.unexpected]);
});

test('async failures distinguish cancellation, storage and network exceptions', () => {
  assert.equal(actionFailure(new DOMException('cancelled', 'AbortError')), undefined);
  assert.equal(actionFailure(new DOMException('private-value', 'QuotaExceededError')), recoveryAdvice.storage);
  assert.equal(actionFailure(new TypeError('Failed to fetch')), recoveryAdvice.network);
  assert.equal(actionFailure('private-value'), recoveryAdvice.unexpected);
});
