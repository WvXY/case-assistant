import { WORKSPACE_SKILLS, type ToolId } from '@/src/skills/registry';
import { THEME_COLORS, type ThemeColor, type UserSettings } from '@/src/types';

type ColorSettings = Pick<UserSettings, 'themeColor' | 'tabColors' | 'tabColorMode'>;
export type TabThemes = Record<ToolId, ThemeColor>;

export const DEFAULT_TAB_COLORS = Object.fromEntries(
  WORKSPACE_SKILLS.map(({ id, defaultColor }) => [id, defaultColor])
) as TabThemes;

export function isThemeColor(value: unknown): value is ThemeColor {
  return typeof value === 'string' && Object.hasOwn(THEME_COLORS, value);
}

/** Older installations used the workspace color for every tab without an override. */
export function colorPreferences(saved: ColorSettings) {
  const themeColor = isThemeColor(saved.themeColor) ? saved.themeColor : 'indigo';
  const tabColors: UserSettings['tabColors'] = {};
  for (const { id } of WORKSPACE_SKILLS) {
    const value = saved.tabColors?.[id];
    if (isThemeColor(value)) tabColors[id] = value;
  }
  const hasPicks = Object.keys(tabColors).length > 0;
  const legacyShared = !saved.tabColorMode && !hasPicks && isThemeColor(saved.themeColor);
  const mode = saved.tabColorMode === 'shared' || legacyShared ? 'shared' : 'individual';
  return {
    themeColor,
    tabColorMode: mode,
    // An empty map explicitly means all tabs follow the workspace. Missing means fresh defaults.
    tabColors: saved.tabColors != null ? tabColors : DEFAULT_TAB_COLORS,
  } as const;
}

/** Resolve every tab, not just the current one, so navigation previews never inherit a neighbor's hue. */
export function resolveTabThemes(settings: ColorSettings): TabThemes {
  const { themeColor, tabColorMode, tabColors } = colorPreferences(settings);
  return Object.fromEntries(WORKSPACE_SKILLS.map(({ id }) => [
    id, tabColorMode === 'shared' ? themeColor : tabColors[id] ?? themeColor,
  ])) as TabThemes;
}
