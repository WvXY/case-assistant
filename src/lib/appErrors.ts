import { isNetworkError } from './apiKey';
import { isModuleLoadError } from './moduleRecovery';

// Exception messages can contain notes, request parameters or server responses.
// Only expose these fixed descriptions, never the original exception.
export const recoveryAdvice = {
  offline: 'You appear to be offline. Reconnect, then reload the page.',
  module: 'A required file could not be downloaded. Reload the page. If that doesn’t work, press Ctrl+Shift+R (⌘+Shift+R on Mac).',
  network: 'Check your connection and try again in a moment.',
  storage: 'The browser could not save your changes. Copy your work before reloading, then check site permissions and available storage.',
  unexpected: 'Try again. If the problem continues, reload the page.',
};

export type Failure = keyof typeof recoveryAdvice;

export function classifyFailure(error: unknown, online = globalThis.navigator?.onLine): Failure {
  if (isModuleLoadError(error)) return online === false ? 'offline' : 'module';
  if (error instanceof Error && isNetworkError(error)) return online === false ? 'offline' : 'network';
  if (error instanceof Error && error.name === 'QuotaExceededError') return 'storage';
  return 'unexpected';
}

/** Ignore deliberate cancellations, not other rejected promises. */
export function actionFailure(error: unknown): string | undefined {
  if (error instanceof Error && error.name === 'AbortError') return;
  return recoveryAdvice[classifyFailure(error)];
}
