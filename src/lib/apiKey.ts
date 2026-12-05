import { getSavedProducts, encodeProductsHeader } from '@/src/lib/products';
import { encodeTeamHeader } from '@/src/lib/customization';
/**
 * The user's Gemini API key, entered in Settings and stored only in this browser.
 * It is sent to this app's own server (never to third parties) in a request header,
 * and the server uses it for that request only.
 */
const STORAGE_KEY = 'case_assistant_gemini_api_key';
const HEADER = 'X-Gemini-Api-Key';
const PRODUCTS_HEADER = 'X-Support-Products';
const TEAM_HEADER = 'X-Support-Team';
const CHANGE_EVENT = 'gemini-api-key-changed';

export function getApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY)?.trim() || '';
  } catch (_) {
    return '';
  }
}

export function setApiKey(key: string) {
  try {
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(STORAGE_KEY, trimmed);
    else localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function onApiKeyChange(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}

/** Masks a key for display, e.g. "AIza…x9Q2". */
export function maskApiKey(key: string): string {
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

/**
 * fetch() for this app's /api routes. Adds the user's API key header when set,
 * and the products and team name from Settings so the server can give the AI that context.
 */
export function apiFetch(input: string, init: RequestInit = {}, keyOverride?: string): Promise<Response> {
  const headers = new Headers(init.headers);
  const key = keyOverride ?? getApiKey();
  if (key) headers.set(HEADER, key);
  const products = getSavedProducts();
  if (products.length) headers.set(PRODUCTS_HEADER, encodeProductsHeader(products));
  const team = encodeTeamHeader();
  if (team) headers.set(TEAM_HEADER, team);
  return fetch(input, { ...init, headers });
}

/** Does the server have its own GEMINI_API_KEY configured? */
export async function fetchServerKeyStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    return Boolean(data.geminiKeyConfigured);
  } catch (_) {
    return false;
  }
}

/** Checks that a key works by asking the server to list models with it. */
export async function verifyApiKey(key?: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await apiFetch('/api/gemini/verify-key', { method: 'POST' }, key);
    const data = await res.json().catch(() => ({}));
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || `HTTP ${res.status}` };
  } catch (e: any) {
    return { ok: false, error: isNetworkError(e) ? SERVER_UNREACHABLE : e?.message || String(e) };
  }
}

export const SERVER_UNREACHABLE =
  "Can't reach the Case Assistant server. Make sure it's running (npm run dev) and reload the page.";

/** True for browser-level fetch failures (server down, offline), not HTTP errors. */
export function isNetworkError(e: any): boolean {
  const msg = String(e?.message || e || '');
  return e instanceof TypeError && /failed to fetch|networkerror|load failed|network request failed/i.test(msg);
}
