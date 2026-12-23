import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar } from '@/src/components/Sidebar';
import { WORKSPACE_SKILLS } from '@/src/skills/registry';
import { THEME_COLORS, type UserSettings } from '@/src/types';
import { colorPreferences, DEFAULT_TAB_COLORS, resolveTabThemes } from './tabThemes';

test('new workspaces give every tab a distinct color with a CSS palette entry', () => {
  const themes = resolveTabThemes({});
  assert.deepEqual(themes, DEFAULT_TAB_COLORS);
  assert.equal(new Set(Object.values(themes)).size, WORKSPACE_SKILLS.length);
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  for (const color of Object.keys(THEME_COLORS)) assert.ok(css.includes(`[data-theme-color="${color}"]`));
});

test('shared mode and reload preserve tab choices, including tabs following the workspace', () => {
  const initial = colorPreferences({});
  const custom: Partial<UserSettings> = {
    ...initial, themeColor: 'amber', tabColors: { ...initial.tabColors, quickReply: 'rose', chatSupport: undefined },
  };
  const resolved = resolveTabThemes(custom);
  assert.deepEqual(resolved, { ...DEFAULT_TAB_COLORS, quickReply: 'rose', chatSupport: 'amber' });
  const saved = colorPreferences(JSON.parse(JSON.stringify({ ...custom, tabColorMode: 'shared' })));
  assert.deepEqual([...new Set(Object.values(resolveTabThemes(saved)))], ['amber']);
  const restored = { ...saved, tabColorMode: 'individual' as const };
  assert.deepEqual(resolveTabThemes(restored), resolved);
  assert.deepEqual(resolveTabThemes({ ...restored, themeColor: 'zinc' }), { ...resolved, chatSupport: 'zinc' });
  assert.deepEqual(resolveTabThemes({ ...restored, tabColors: DEFAULT_TAB_COLORS }), DEFAULT_TAB_COLORS);
});

test('existing global and sparse per-tab settings keep their original colors', () => {
  const shared = colorPreferences({ themeColor: 'rose' });
  assert.equal(shared.tabColorMode, 'shared');
  assert.ok(Object.values(resolveTabThemes(shared)).every(color => color === 'rose'));
  const legacy = colorPreferences({ themeColor: 'emerald', tabColors: { factChecker: 'blue' } });
  const colors = resolveTabThemes(legacy);
  assert.equal(colors.factChecker, 'blue');
  assert.equal(colors.quickReply, 'emerald');
  assert.equal(resolveTabThemes({ tabColors: { quickReply: 'cyan' } }).factChecker, 'indigo');
  const invalid = colorPreferences(JSON.parse('{"themeColor":"bad","tabColors":{"chatSupport":"toString","oldTab":"rose"}}'));
  assert.equal(invalid.themeColor, 'indigo');
  assert.deepEqual(invalid.tabColors, {});
});

test('desktop and mobile navigation render the same per-tab colors and selected tab', () => {
  const noop = () => {};
  const colors = resolveTabThemes({ tabColors: { ...DEFAULT_TAB_COLORS, quickReply: 'zinc' } });
  const html = renderToStaticMarkup(createElement(Sidebar, {
    activeModule: 'quickReply', colors, isDarkMode: false, isCollapsed: false,
    setActiveModule: noop, setIsDarkMode: noop, onOpenTutorial: noop, onOpenShortcuts: noop, onSearch: noop,
    onOpenDialogSkill: noop, onToggleSidebar: noop,
  }));
  for (const color of Object.values(colors)) assert.equal(html.split(`data-theme-color="${color}"`).length - 1, 2);
  const selected = html.match(/<button[^>]*aria-current="page"[^>]*>/g) ?? [];
  assert.equal(selected.length, 2);
  assert.ok(selected.every(button => button.includes('data-theme-color="zinc"')));
});
