import { Plus, Trash2, Package, RotateCcw } from 'lucide-react';
import type { Product, UserSettings } from '@/src/types';
import { DEFAULT_PRODUCTS } from '@/src/lib/customization';

interface ProductsSettingsProps {
  userSettings: UserSettings;
  setUserSettings: (settings: UserSettings) => void;
}

const newId = () => `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** Edit the list of products/services the team supports. Saved with the rest of Settings. */
export function ProductsSettings({ userSettings, setUserSettings }: ProductsSettingsProps) {
  const products = userSettings.products ?? DEFAULT_PRODUCTS;
  const isDefault = userSettings.products === undefined;

  const update = (next: Product[]) => setUserSettings({ ...userSettings, products: next });
  const updateOne = (id: string, patch: Partial<Product>) =>
    update(products.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const add = () => update([...products, { id: newId(), name: '', docsUrl: '', description: '' }]);
  const remove = (id: string) => update(products.filter((p) => p.id !== id));

  const input =
    'w-full h-8 px-2 text-xs bg-white dark:bg-zinc-950 text-foreground border border-border rounded-lg focus:outline-none';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2">
          <Package className="w-3.5 h-3.5 text-brand" />
          <h3 className="text-xs font-semibold text-foreground">
            Products you support
          </h3>
        </div>
        <span className="text-[12px] font-medium text-muted-foreground">
          {products.length} {products.length === 1 ? 'product' : 'products'}
        </span>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        The AI uses these names and descriptions as context in every tool, and the Fact Checker prefers these
        documentation sites when it verifies claims.
      </p>

      {products.length === 0 && (
        <div className="rounded-xl p-3 border border-dashed border-border text-xs text-muted-foreground text-center">
          No products yet. Add the products or services your team supports.
        </div>
      )}

      <div className="space-y-2">
        {products.map((p, i) => (
          <div
            key={p.id}
            className="rounded-xl p-2.5 border border-border bg-muted dark:bg-zinc-800 space-y-1.5 shadow-xs"
          >
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] font-semibold text-muted-foreground w-4 shrink-0">{i + 1}</span>
              <input
                value={p.name}
                onChange={(e) => updateOne(p.id, { name: e.target.value })}
                placeholder="Product name (e.g. Acme Billing API)"
                aria-label={`Product ${i + 1} name`}
                className={`${input} font-medium`}
              />
              <button
                type="button"
                onClick={() => remove(p.id)}
                title="Remove product"
                aria-label={`Remove product ${i + 1}`}
                className="rounded-lg h-8 w-8 shrink-0 border border-border bg-card text-brand hover:bg-danger hover:text-white flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-5">
              <input
                value={p.docsUrl || ''}
                onChange={(e) => updateOne(p.id, { docsUrl: e.target.value })}
                placeholder="Docs URL (e.g. https://docs.acme.com)"
                aria-label={`Product ${i + 1} documentation URL`}
                className={`${input} font-mono`}
              />
              <input
                value={p.description || ''}
                onChange={(e) => updateOne(p.id, { description: e.target.value })}
                placeholder="Short description (optional)"
                aria-label={`Product ${i + 1} description`}
                className={input}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={add}
          className="h-8 px-3 text-xs font-medium rounded-lg border border-border bg-card text-foreground hover:bg-accent shadow-xs cursor-pointer flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add product</span>
        </button>
        {!isDefault && (
          <button
            type="button"
            onClick={() => setUserSettings({ ...userSettings, products: undefined })}
            className="h-8 px-3 text-xs font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Google Cloud defaults</span>
          </button>
        )}
      </div>
    </div>
  );
}
