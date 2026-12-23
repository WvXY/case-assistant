import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Clock, Keyboard, Moon, Palette, PanelLeft, Plus, Settings, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/src/components/ui/sonner';
import { TooltipProvider } from '@/src/components/ui/tooltip';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Sidebar } from '@/src/components/Sidebar';
import { CommandPalette, type Command } from '@/src/components/CommandPalette';
import { MINIMIZED_PANEL_KEYS } from '@/src/components/PanelPair';
import type { SettingsTab } from '@/src/components/SettingsView';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import { useSettings } from '@/src/hooks/useSettings';
import { useAppearance } from '@/src/hooks/useAppearance';
import { getApiKey, fetchServerKeyStatus } from '@/src/lib/apiKey';
import { resolveModel } from '@/src/lib/models';
import { normalizeWorkspaceModule, WORKSPACE_MODULES, type ActiveModuleType } from '@/src/lib/workspaceNavigation';

const CaseUnderstander = lazy(() => import('@/src/features/caseUnderstander/CaseUnderstander').then(m => ({ default: m.CaseUnderstander })));
const QuickEmailWriter = lazy(() => import('@/src/features/quickEmail/QuickEmailWriter').then(m => ({ default: m.QuickEmailWriter })));
const ChatSupport = lazy(() => import('@/src/features/chat/ChatSupport').then(m => ({ default: m.ChatSupport })));
const DraftRewriter = lazy(() => import('@/src/features/draftRewriter/DraftRewriter').then(m => ({ default: m.DraftRewriter })));
const ClosingCase = lazy(() => import('@/src/features/closingCase/ClosingCase').then(m => ({ default: m.ClosingCase })));
const EscalationDrafter = lazy(() => import('@/src/features/escalation/EscalationDrafter').then(m => ({ default: m.EscalationDrafter })));
const FactChecker = lazy(() => import('@/src/features/factChecker/FactChecker').then(m => ({ default: m.FactChecker })));
const TemplateManager = lazy(() => import('@/src/features/templates/TemplateManager').then(m => ({ default: m.TemplateManager })));
const SettingsView = lazy(() => import('@/src/components/SettingsView').then(m => ({ default: m.SettingsView })));
const ShortcutsDialog = lazy(() => import('@/src/components/ShortcutsDialog').then(m => ({ default: m.ShortcutsDialog })));
const TimeConverterModal = lazy(() => import('@/src/components/TimeConverterModal').then(m => ({ default: m.TimeConverterModal })));

type Dialog = 'commands' | 'time' | 'shortcuts' | null;

export default function App() {
  const { userSettings, setUserSettings, saveSettings } = useSettings();
  const [savedModule, setActiveModule] = usePersistentState('tsr_active_module', 'caseUnderstander');
  const activeModule = normalizeWorkspaceModule(savedModule);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('signatures');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [selectedText, setSelectedText] = useState('');
  const { isDarkMode, setIsDarkMode } = useAppearance(userSettings, activeModule);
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

  const newSession = useCallback(() => {
    if (activeModule === 'quickReply') window.dispatchEvent(new Event('tsr:new-quick-reply'));
    if (activeModule === 'chatSupport') window.dispatchEvent(new Event('tsr:new-chat'));
  }, [activeModule]);
  const canStart = activeModule === 'quickReply' || activeModule === 'chatSupport';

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
      else if (mod && key === 'n' && canStart) newSession();
      else if (e.altKey && !mod && !e.shiftKey) {
        const tool = WORKSPACE_MODULES.find(m => `Digit${m.key}` === e.code || String(m.key) === key);
        if (!tool) return;
        setActiveModule(tool.id);
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, desktop, canStart, newSession, openDialog, setActiveModule, toggleSidebar]);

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

  // Only the destination module mounts, so put the handoff in its existing storage first.
  function transfer(target: 'quickReply' | 'draftRewriter' | 'factChecker', values: Record<string, string | null>) {
    try {
      for (const [key, value] of Object.entries(values)) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }
      localStorage.removeItem(MINIMIZED_PANEL_KEYS[target]);
      setActiveModule(target);
    } catch {
      toast.error('Could not transfer text. Check your browser storage or copy the text manually.');
    }
  }
  const onTransferToQuickReply = (email: string, notes: string) => transfer('quickReply', {
    tsr_quick_prev_email: email, tsr_quick_notes: notes,
  });
  const onTransferToDraftRewriter = (text: string) => transfer('draftRewriter', { draft_rewriter_text: text });
  const onTransferToFactChecker = (text: string, autoRun = true) => {
    if (!text.trim()) {
      toast.error('No text available to send to Fact Checker.');
      return;
    }
    transfer('factChecker', {
      tsr_factcheck_result: null, tsr_factcheck_input: text, tsr_factcheck_pending_autorun: autoRun ? 'true' : null,
    });
  };

  const commands: Command[] = [
    ...WORKSPACE_MODULES.map(tool => ({ ...tool, shortcut: `Alt ${tool.key}`, run: () => setActiveModule(tool.id) })),
    { label: 'Time converter', Icon: Clock, keywords: 'timezone date timestamps convert', run: () => setDialog('time') },
    { label: 'Settings', Icon: Settings, keywords: 'products signatures defaults API key', run: () => openSettings('signatures') },
    { label: 'Appearance', Icon: Palette, keywords: 'theme font color favicon', run: () => openSettings('appearance') },
    { label: isDarkMode ? 'Light mode' : 'Dark mode', Icon: isDarkMode ? Sun : Moon, keywords: 'toggle theme', run: () => setIsDarkMode(!isDarkMode) },
    { label: 'Keyboard shortcuts', Icon: Keyboard, keywords: 'help keys', run: () => setDialog('shortcuts') },
  ];
  if (desktop) commands.push({ label: 'Toggle sidebar', Icon: PanelLeft, keywords: 'expand collapse', run: toggleSidebar });
  if (canStart) commands.push({ label: activeModule === 'quickReply' ? 'New draft' : 'New chat', Icon: Plus, keywords: 'new session', run: newSession });

  const toolProps = { userSettings, selectedModel: resolveModel(userSettings.defaultModel) };
  const transfers = { onTransferToQuickReply, onTransferToDraftRewriter };
  return (
    <ErrorBoundary>
      <Toaster position="top-center" theme={isDarkMode ? 'dark' : 'light'} />
      <TooltipProvider>
        <div data-layout-mode={userSettings.layoutMode || 'compact'} className="flex flex-col md:flex-row h-dvh bg-background text-foreground overflow-hidden font-sans relative">
          <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode}
            isCollapsed={collapsed} onToggleSidebar={toggleSidebar} colors={userSettings.tabColors}
            onOpenShortcuts={() => openDialog('shortcuts')} onSearch={() => openDialog('commands')} onConvertTime={() => openDialog('time')} />
          <main className={`flex-1 flex min-h-0 min-w-0 overflow-hidden ${userSettings.layoutMode === 'comfortable' ? 'p-4 sm:p-6' : 'p-2 sm:p-3'}`}>
            <Suspense fallback={<p role="status" className="m-auto text-sm text-muted-foreground">Loading workspace…</p>}>
              {activeModule === 'caseUnderstander' && <CaseUnderstander {...toolProps} onTransferToQuickReply={onTransferToQuickReply} />}
              {activeModule === 'quickReply' && <QuickEmailWriter {...toolProps} onTransferToDraftRewriter={onTransferToDraftRewriter} onTransferToFactChecker={onTransferToFactChecker} />}
              {activeModule === 'chatSupport' && <ChatSupport {...toolProps} {...transfers} />}
              {activeModule === 'draftRewriter' && <DraftRewriter {...toolProps} onTransferToFactChecker={onTransferToFactChecker} />}
              {activeModule === 'closingCase' && <ClosingCase {...toolProps} {...transfers} onTransferToFactChecker={onTransferToFactChecker} />}
              {activeModule === 'escalation' && <EscalationDrafter {...toolProps} {...transfers} />}
              {activeModule === 'factChecker' && <FactChecker {...toolProps} {...transfers} />}
              {activeModule === 'templates' && <TemplateManager {...toolProps} {...transfers} />}
              {activeModule === 'settings' && <SettingsView activeTab={settingsTab} setActiveTab={setSettingsTab} userSettings={userSettings}
                setUserSettings={setUserSettings} onSave={saveSettings} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />}
            </Suspense>
          </main>
          {dialog === 'commands' && <CommandPalette commands={commands} onClose={closeDialog} />}
          <Suspense fallback={null}>
            {dialog === 'time' && <TimeConverterModal {...toolProps} isOpen onClose={closeDialog} initialText={selectedText} />}
            {dialog === 'shortcuts' && <ShortcutsDialog isOpen onClose={closeDialog} />}
          </Suspense>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  );
}
