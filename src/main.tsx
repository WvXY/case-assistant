import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { actionFailure, classifyFailure } from './lib/appErrors';
import { shouldRetryModuleLoad } from './lib/moduleRecovery';
import './index.css';

window.addEventListener('vite:preloadError', (event: Event & { payload?: unknown }) => {
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (shouldRetryModuleLoad(event.payload, navigation?.type, navigator)) window.location.reload();
}, { once: true });

// React boundaries do not catch exceptions in event handlers or async callbacks.
function reportActionFailure(error: unknown) {
  const description = actionFailure(error);
  if (description) toast.error('The action could not finish', { description, id: 'unhandled-action' });
}
window.addEventListener('unhandledrejection', event => reportActionFailure(event.reason));
window.addEventListener('error', event => {
  if (event.error) reportActionFailure(event.error);
});

createRoot(document.getElementById('root')!, {
  onCaughtError: error => console.error('Case Assistant caught an error:', classifyFailure(error)),
}).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
