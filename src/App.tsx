import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Keyboard, Moon, Palette, PanelLeft, Plus, Settings, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/src/components/ui/sonner';
import { TooltipProvider } from '@/src/components/ui/tooltip';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Sidebar } from '@/src/components/Sidebar';
import { CommandPalette, type Command } from '@/src/components/CommandPalette';
import type { SettingsTab } from '@/src/components/SettingsView';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import { useSettings } from '@/src/hooks/useSettings';
import { useAppearance } from '@/src/hooks/useAppearance';
import { getApiKey, fetchServerKeyStatus } from '@/src/lib/apiKey';
import { resolveModel } from '@/src/lib/models';
import { DEFAULT_SKILL_ID, DIALOG_SKILLS, WORKSPACE_SKILLS, resolveWorkspace, type DialogSkillId } from '@/src/skills/registry';
import { createTransfers } from '@/src/skills/transfers';

const SettingsView = lazy(() => import('@/src/components/SettingsView').then(m => ({ default: m.SettingsView })));
const ShortcutsDialog = lazy(() => import('@/src/components/ShortcutsDialog').then(m => ({ default: m.ShortcutsDialog })));

type Dialog = 'commands' | 'shortcuts' | DialogSkillId | null;

export default function App() {
  const { userSettings, setUserSettings, saveSettings } = useSettings();
  const [savedModule, setActiveModule] = usePersistentState<string>('tsr_active_module', DEFAULT_SKILL_ID);
  const activeSkill = resolveWorkspace(savedModule);
  const activeModule = activeSkill?.id ?? 'settings';
  const newSession = activeSkill?.newSession;
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('signatures');
  const [dialog, setDialog] = useState<Dialog>(null);
  const dialogSkill = DIALOG_SKILLS.find(skill => skill.id === dialog);
  const [selectedText, setSelectedText] = useState('');
  const { isDarkMode, setIsDarkMode, tabThemes } = useAppearance(userSettings, activeModule);
  const [sidebar, setSidebar] = usePersistentState('tsr_sidebar_collapsed', 'auto');
  const wide = useMinWidth(1120);
  const desktop = useMinWidth(768);
  const collapsed = sidebar === 'true' || (sidebar === 'auto' && !wide);
  const toggleSidebar = useCallback(() => setSidebar(String(!collapsed)), [collapsed, setSidebar]);
  const closeDialog = () => setDialog(null);
  const openSettings = useCallback((tab: SettingsTab) => {
    setSettingsTab(tab);
    setActiveModule('settings');
  }, [setActiveModule]);

  // Capture selected case text before the command palette takes focus. Never read settings fields.
  const openDialog = useCallback((next: Dialog) => {
    const selection = activeModule === 'settings' ? '' : window.getSelection()?.toString() ?? '';
    setSelectedText(selection);
    setDialog(next);
  }, [activeModule]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.repeat) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'k' && dialog === 'commands') {
        e.preventDefault();
        setDialog(null);
        return;
      }
      if (dialog || document.querySelector('[role="dialog"]')) return;
      if (mod && key === 'k') openDialog('commands');
      else if (mod && key === '/') openDialog('shortcuts');
      else if (mod && key === ',') setActiveModule('settings');
      else if (mod && key === 'b' && desktop && !(e.target instanceof HTMLElement && e.target.isContentEditable)) toggleSidebar();
      else if (mod && key === 'n' && newSession) newSession.run();
      else if (e.altKey && !mod && !e.shiftKey) {
        const tool = WORKSPACE_SKILLS.find(m => `Digit${m.key}` === e.code || String(m.key) === key);
        if (!tool) return;
        setActiveModule(tool.id);
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, desktop, newSession, openDialog, setActiveModule, toggleSidebar]);

  useEffect(() => {
    if (getApiKey()) return;
    let current = true;
    fetchServerKeyStatus().then(hasKey => {
      if (!hasKey && current && !getApiKey()) toast.warning('Add your Gemini API key to get started', {
        id: 'missing-api-key', duration: 10000,
        action: { label: 'Open Settings', onClick: () => openSettings('preferences') },
      });
    });
    return () => { current = false; };
  }, [openSettings]);

  const commands: Command[] = [
    ...WORKSPACE_SKILLS.map(({ id, label, Icon, keywords, key }) => ({
      label, Icon, keywords, color: tabThemes[id], shortcut: `Alt ${key}`, run: () => setActiveModule(id),
    })),
    ...DIALOG_SKILLS.map(({ id, label, Icon, keywords }) => ({ label, Icon, keywords, run: () => setDialog(id) })),
    { label: 'Settings', Icon: Settings, keywords: 'products signatures defaults API key', run: () => openSettings('signatures') },
    { label: 'Appearance', Icon: Palette, keywords: 'theme font color tab colors favicon', run: () => openSettings('appearance') },
    { label: isDarkMode ? 'Light mode' : 'Dark mode', Icon: isDarkMode ? Sun : Moon, keywords: 'toggle theme', run: () => setIsDarkMode(!isDarkMode) },
    { label: 'Keyboard shortcuts', Icon: Keyboard, keywords: 'help keys', run: () => setDialog('shortcuts') },
  ];
  if (desktop) commands.push({ label: 'Toggle sidebar', Icon: PanelLeft, keywords: 'expand collapse', run: toggleSidebar });
  if (newSession) commands.push({ ...newSession, Icon: Plus, keywords: 'new session' });

  const toolProps = { userSettings, selectedModel: resolveModel(userSettings.defaultModel) };
  const transfers = createTransfers(setActiveModule, toast.error);
  return (
    <ErrorBoundary>
      <Toaster position="top-center" theme={isDarkMode ? 'dark' : 'light'} />
      <TooltipProvider>
        <div data-layout-mode={userSettings.layoutMode || 'compact'} className="flex flex-col md:flex-row h-dvh bg-background text-foreground overflow-hidden font-sans relative">
          <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode}
            isCollapsed={collapsed} onToggleSidebar={toggleSidebar} colors={tabThemes}
            onOpenShortcuts={() => openDialog('shortcuts')} onSearch={() => openDialog('commands')} onOpenDialogSkill={openDialog} />
          <main className={`flex-1 flex min-h-0 min-w-0 overflow-hidden ${userSettings.layoutMode === 'comfortable' ? 'p-4 sm:p-6' : 'p-2 sm:p-3'}`}>
            <Suspense fallback={<p role="status" className="m-auto text-sm text-muted-foreground">Loading workspace…</p>}>
              {activeSkill ? (
                <activeSkill.View {...toolProps} {...transfers} />
              ) : (
                <SettingsView activeTab={settingsTab} setActiveTab={setSettingsTab} userSettings={userSettings}
                  setUserSettings={setUserSettings} onSave={saveSettings} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
              )}
            </Suspense>
          </main>
          {dialog === 'commands' && <CommandPalette commands={commands} onClose={closeDialog} />}
          <Suspense fallback={null}>
            {dialogSkill && <dialogSkill.View {...toolProps} isOpen onClose={closeDialog} initialText={selectedText} />}
            {dialog === 'shortcuts' && <ShortcutsDialog isOpen onClose={closeDialog} />}
          </Suspense>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  );
}
