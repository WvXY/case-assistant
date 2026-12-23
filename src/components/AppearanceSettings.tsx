import { Laptop, Moon, Sun } from 'lucide-react';
import type { ThemeColor, UserSettings } from '@/src/types';
import { WORKSPACE_MODULES } from '@/src/lib/workspaceNavigation';
import { getFavicon, ICONS } from '@/src/lib/favicon';
import { Segmented } from './ui/segmented';

const accents: Record<ThemeColor, string> = {
  indigo: 'Indigo', blue: 'Ocean', emerald: 'Emerald', amber: 'Amber', rose: 'Rose', zinc: 'Graphite',
};
const colors = Object.keys(accents) as ThemeColor[];
const panel = 'min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm space-y-4';
const row = 'flex items-center justify-between flex-wrap gap-2 text-sm';
const select = 'h-8 rounded-lg border border-border bg-card px-2 text-xs cursor-pointer';

interface Props {
  settings: UserSettings;
  onChange: (settings: UserSettings) => void;
  dark: boolean;
  setDark: (dark: boolean) => void;
}

export function AppearanceSettings({ settings, onChange, dark, setDark }: Props) {
  const update = (changes: Partial<UserSettings>) => onChange({ ...settings, ...changes });
  return (
    <div className="grid gap-4 lg:grid-cols-2 items-start">
      <section className={panel}>
        <h2 className="text-sm font-semibold">Workspace</h2>
        <div className={row}>Theme
          <Segmented aria-label="Theme" value={dark ? 'dark' : 'light'} onChange={v => setDark(v === 'dark')}
            options={[{ value: 'light', label: <><Sun className="size-4" />Light</> }, { value: 'dark', label: <><Moon className="size-4" />Dark</> }]} />
        </div>
        <label className={row}>Style
          <select className={select} value={settings.uiStyle || 'modern'} onChange={e => update({ uiStyle: e.target.value as UserSettings['uiStyle'] })}>
            <option value="modern">Modern</option><option value="minimalism">Minimal</option><option value="glass">Glass</option>
            <option value="neumorphism">Soft relief</option><option value="mondrian">Mondrian</option>
          </select>
        </label>
        <div className={row}>Spacing
          <Segmented aria-label="Spacing" value={settings.layoutMode || 'compact'} onChange={layoutMode => update({ layoutMode })}
            options={[{ value: 'compact', label: <><Laptop className="size-4" />Compact</> }, { value: 'comfortable', label: 'Comfortable' }]} />
        </div>
        <div className={`${row} pt-4 border-t border-border`}>Text size
          <Segmented aria-label="Text size" value={settings.fontScale || 'default'} onChange={fontScale => update({ fontScale })}
            options={[{ value: 'compact', label: 'Small' }, { value: 'default', label: 'Default' }, { value: 'comfortable', label: 'Large' }]} />
        </div>
        <div className={row}>Interface font
          <Segmented aria-label="Interface font" value={settings.uiFont || 'geist'} onChange={uiFont => update({ uiFont })}
            options={[{ value: 'geist', label: 'Geist' }, { value: 'system', label: 'System' }, { value: 'serif', label: 'Serif' }]} />
        </div>
        <div className={row}>Code font
          <Segmented aria-label="Code font" value={settings.monoFont || 'system'} onChange={monoFont => update({ monoFont })}
            options={[{ value: 'system', label: 'System' }, { value: 'courier', label: 'Courier' }]} />
        </div>
        <div className="text-sm p-3 rounded-lg bg-muted">The service is back online. <code className="font-mono text-xs">HTTP 200 OK</code></div>
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Browser tab icon</h3>
          <div className="flex flex-wrap gap-1.5">
            {['Default', ...ICONS.map(icon => icon.name)].map(name => (
              <button key={name} type="button" title={name} aria-label={name} aria-pressed={(settings.websiteFavicon || 'Default') === name}
                onClick={() => update({ websiteFavicon: name === 'Default' ? undefined : name })}
                className="border border-border cursor-pointer p-1.5 text-xs rounded-lg aria-pressed:border-brand aria-pressed:bg-brand-soft">
                {name === 'Default' ? name : <img width={22} height={22} src={getFavicon(name)} alt="" />}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className={panel}>
        <h2 className="text-sm font-semibold">Accent color</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {colors.map(color => (
            <button key={color} type="button" data-theme-color={color} aria-pressed={(settings.themeColor || 'indigo') === color}
              onClick={() => update({ themeColor: color })}
              className="p-2 flex gap-2 items-center text-xs cursor-pointer rounded-lg border border-border aria-pressed:border-brand aria-pressed:bg-brand-soft">
              <span className="size-4 rounded-full bg-brand" />{accents[color]}
            </button>
          ))}
        </div>
        <div className={`${row} pt-4 border-t border-border`}>
          <h3 className="font-medium">Tool colors</h3>
          <button type="button" onClick={() => update({ tabColors: undefined })} className="cursor-pointer text-brand text-xs">Reset tool colors</button>
        </div>
        {WORKSPACE_MODULES.map(({ id, label, Icon }) => (
          <label key={id} className={row}>
            <span className="flex items-center gap-2"><Icon data-theme-color={settings.tabColors?.[id]} className="size-4 text-brand" />{label}</span>
            <select className={select} value={settings.tabColors?.[id] || ''} onChange={e => update({ tabColors: { ...settings.tabColors, [id]: e.target.value || undefined } })}>
              <option value="">Default</option>{colors.map(color => <option key={color} value={color}>{accents[color]}</option>)}
            </select>
          </label>
        ))}
      </section>
    </div>
  );
}
