import type { Product } from '@/src/types';
import { getSavedSettings, productsOf } from '@/src/lib/customization';

/** Products from Settings → Products, or the built-in defaults when never edited (only entries with a name). */
export function getSavedProducts(): Product[] {
  const { products } = getSavedSettings();
  return productsOf({ products: Array.isArray(products) ? products : undefined });
}

/** Hostname of a docs URL, e.g. "https://docs.acme.com/api" → "docs.acme.com". */
export function docsDomain(url?: string): string {
  if (!url?.trim()) return '';
  try {
    return new URL(url.includes('://') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch (_) {
    return '';
  }
}

/** Fact-checker scope text describing the user's products and their docs. */
export function productsDocScope(products: Product[]): string {
  const names = products.map((p) => p.name.trim());
  const domains = [...new Set(products.map((p) => docsDomain(p.docsUrl)).filter(Boolean))];
  return `Official documentation for ${names.join(', ')}${domains.length ? ` (${domains.join(', ')})` : ''}`;
}

/** Base64 (UTF-8 safe) JSON sent in the X-Support-Products header. */
export function encodeProductsHeader(products: Product[]): string {
  const payload = products.slice(0, 20).map(({ name, docsUrl, description }) => ({
    name: name.trim().slice(0, 120),
    docsUrl: (docsUrl || '').trim().slice(0, 300),
    description: (description || '').trim().slice(0, 300),
  }));
  // Base64 can exceed the web server's header limit, especially for CJK descriptions.
  const encoder = new TextEncoder();
  let bytes = encoder.encode(JSON.stringify(payload));
  for (const field of ['description', 'docsUrl'] as const) {
    if (bytes.length <= 8_000) break;
    for (const item of payload) item[field] = '';
    bytes = encoder.encode(JSON.stringify(payload));
  }
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
