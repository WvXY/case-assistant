import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { usePersistentState } from './usePersistentState';
import type { UserSettings } from '@/src/types';
import type { ActiveModuleType } from '@/src/lib/workspaceNavigation';
import { getFavicon } from '@/src/lib/favicon';
import { resolveTabThemes } from '@/src/lib/tabThemes';

export function useAppearance(settings: UserSettings, active: ActiveModuleType) {
  const [choice, setChoice] = usePersistentState<string>('tsr_theme', '');
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const isDarkMode = choice ? choice === 'dark' : systemDark;
  const setIsDarkMode = useCallback((dark: boolean) => setChoice(dark ? 'dark' : 'light'), [setChoice]);
  const { tabColors, tabColorMode, themeColor } = settings;
  const tabThemes = useMemo(() => resolveTabThemes({ tabColors, tabColorMode, themeColor }), [tabColors, tabColorMode, themeColor]);
  const accent = active === 'settings' ? themeColor : tabThemes[active];

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const change = () => setSystemDark(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkMode);
    root.dataset.themeColor = accent || 'indigo';
    root.dataset.uiStyle = settings.uiStyle || 'modern';
    root.dataset.uiFont = settings.uiFont || 'geist';
    root.dataset.monoFont = settings.monoFont || 'system';
    root.dataset.fontScale = settings.fontScale || 'default';
  }, [isDarkMode, accent, settings.uiStyle, settings.uiFont, settings.monoFont, settings.fontScale]);

  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) return;
    const original = icon.href;
    icon.href = getFavicon(settings.websiteFavicon) ?? original;
    return () => { icon.href = original; };
  }, [settings.websiteFavicon]);

  return { isDarkMode, setIsDarkMode, tabThemes };
}
