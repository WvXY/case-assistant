import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { Toaster } from '@/src/components/ui/sonner';
import { toast } from 'sonner';
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Sidebar, ActiveModuleType } from '@/src/components/Sidebar';
import { DraftRewriter } from '@/src/features/draftRewriter/DraftRewriter';
import { QuickEmailWriter } from '@/src/features/quickEmail/QuickEmailWriter';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { MINIMIZED_PANEL_KEYS } from '@/src/components/PanelPair';
import { ChatSupport } from '@/src/features/chat/ChatSupport';
import { SettingsView, SettingsTab } from '@/src/components/SettingsView';
import { ClosingCase } from '@/src/features/closingCase/ClosingCase';
import { EscalationDrafter } from '@/src/features/escalation/EscalationDrafter';
import { FactChecker } from '@/src/features/factChecker/FactChecker';
import { useSettings } from '@/src/hooks/useSettings';
import { getApiKey, fetchServerKeyStatus } from '@/src/lib/apiKey';
import { resolveModel } from '@/src/lib/models';

const ShortcutsDialog = React.lazy(() => import('@/src/components/ShortcutsDialog').then(module => ({ default: module.ShortcutsDialog })));

export default function App() {
  const { userSettings, setUserSettings, saveSettings } = useSettings();
  const model = resolveModel(userSettings.defaultModel);

  // UI state - Default to Fact Checker so the user immediately sees the new Fact Checker tab
  const [activeModule, setActiveModuleState] = useState<ActiveModuleType>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('tsr_active_module');
        if (saved === 'consult') return 'escalation'; // renamed module
        if (saved && ['quickReply', 'chatSupport', 'draftRewriter', 'settings', 'closingCase', 'escalation', 'factChecker'].includes(saved)) {
          return saved as ActiveModuleType;
        }
      }
    } catch (_) {}
    return 'factChecker';
  });

  const setActiveModule = useCallback((mod: ActiveModuleType) => {
    setActiveModuleState(mod);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('tsr_active_module', mod);
      }
    } catch (_) {}
  }, []);

  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('signatures');
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Dark mode: follows the system until the user picks a theme
  const [themeChoice, setThemeChoice] = usePersistentState<string>('tsr_theme', '');
  const [isSystemDark, setIsSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const isDarkMode = themeChoice ? themeChoice === 'dark' : isSystemDark;
  const setIsDarkMode = useCallback((dark: boolean) => setThemeChoice(dark ? 'dark' : 'light'), [setThemeChoice]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setIsSystemDark(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Apply theme color attribute to root
  useEffect(() => {
    if (userSettings?.themeColor) {
      document.documentElement.setAttribute('data-theme-color', userSettings.themeColor);
    } else {
      document.documentElement.removeAttribute('data-theme-color');
    }
  }, [userSettings?.themeColor]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setActiveModule('settings');
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (activeModule === 'quickReply') {
          window.dispatchEvent(new CustomEvent('tsr:new-quick-reply'));
        } else if (activeModule === 'chatSupport') {
          window.dispatchEvent(new CustomEvent('tsr:new-chat'));
        }
      }
      if (e.key === 'Escape') {
        setIsShortcutsOpen(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [activeModule, setActiveModule]);

  // Inter-module transfer handlers
  const handleTransferToQuickReply = useCallback((email: string, draftContent: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('tsr_quick_prev_email', email);
      localStorage.setItem('tsr_quick_notes', draftContent);
      localStorage.removeItem(MINIMIZED_PANEL_KEYS.quickReply);
      window.dispatchEvent(new CustomEvent('tsr:load-quick-reply', {
        detail: { previousEmail: email, quickNotes: draftContent }
      }));
    }
    setActiveModule('quickReply');
  }, []);

  const handleTransferToDraftRewriter = useCallback((draftText: string) => {
    if (draftText && typeof window !== 'undefined') {
      localStorage.setItem('draft_rewriter_text', draftText);
      localStorage.removeItem(MINIMIZED_PANEL_KEYS.draftRewriter);
    }
    setActiveModule('draftRewriter');
  }, [setActiveModule]);

  const handleTransferToFactChecker = useCallback((textToAudit: string, autoRun: boolean = true) => {
    if (!textToAudit || !textToAudit.trim()) {
      toast.error("No text available to send to Fact Checker.");
      return;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('tsr_factcheck_input', textToAudit);
      localStorage.removeItem(MINIMIZED_PANEL_KEYS.factChecker);
      if (autoRun) {
        localStorage.setItem('tsr_factcheck_pending_autorun', 'true');
      }
      window.dispatchEvent(new CustomEvent('tsr:load-fact-checker', {
        detail: { text: textToAudit, autoRun }
      }));
    }
    setActiveModule('factChecker');
  }, [setActiveModule]);


  // First run: prompt for a Gemini API key if neither the browser nor the server has one
  useEffect(() => {
    if (getApiKey()) return;
    fetchServerKeyStatus().then((serverHasKey) => {
      if (serverHasKey) return;
      toast.warning('Add your Gemini API key to get started', {
        id: 'missing-api-key',
        duration: 10000,
        action: {
          label: 'Open Settings',
          onClick: () => {
            setSettingsInitialTab('preferences');
            setActiveModule('settings');
          }
        }
      });
    });
  }, [setActiveModule]);

  return (
    <ErrorBoundary>
      <Toaster position="top-center" theme={isDarkMode ? 'dark' : 'light'} />
      <TooltipProvider>
      <div 
        data-layout-mode={userSettings?.layoutMode || 'compact'}
        className={`flex flex-col md:flex-row h-dvh bg-background text-foreground overflow-hidden font-sans relative ${isDarkMode ? 'dark' : ''}`}
      >
        <Sidebar
          activeModule={activeModule}
          setActiveModule={setActiveModule}
          isDarkMode={isDarkMode}
          setIsDarkMode={setIsDarkMode}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
        />

        <main className={`flex-1 flex min-h-0 min-w-0 overflow-hidden ${
          userSettings?.layoutMode === 'comfortable' ? 'p-4 sm:p-6' : 'p-2 sm:p-3'
        }`}>
          {activeModule === 'quickReply' && (
            <QuickEmailWriter 
              selectedModel={model}
              onTransferToDraftRewriter={handleTransferToDraftRewriter}
              onTransferToFactChecker={handleTransferToFactChecker}
              userSettings={userSettings}
            />
          )}
          {activeModule === 'chatSupport' && (
            <ChatSupport 
              selectedModel={model}
              onTransferToQuickReply={handleTransferToQuickReply}
              onTransferToDraftRewriter={handleTransferToDraftRewriter}
              userSettings={userSettings}
            />
          )}
          {activeModule === 'draftRewriter' && (
            <DraftRewriter 
              selectedModel={model} 
              userSettings={userSettings}
            />
          )}
          {activeModule === 'settings' && (
            <SettingsView 
              key={settingsInitialTab}
              initialTab={settingsInitialTab}
              userSettings={userSettings} 
              setUserSettings={setUserSettings} 
              onSave={saveSettings} 
              setActiveModule={setActiveModule}
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
            />
          )}
          {activeModule === 'closingCase' && (
            <ClosingCase 
              userSettings={userSettings}
              selectedModel={model}
              onTransferToQuickReply={handleTransferToQuickReply}
              onTransferToDraftRewriter={handleTransferToDraftRewriter}
              onTransferToFactChecker={handleTransferToFactChecker}
            />
          )}
          {activeModule === 'escalation' && (
            <EscalationDrafter 
              userSettings={userSettings}
              selectedModel={model}
              onTransferToQuickReply={handleTransferToQuickReply}
              onTransferToDraftRewriter={handleTransferToDraftRewriter}
            />
          )}
          {activeModule === 'factChecker' && (
            <FactChecker 
              userSettings={userSettings}
              selectedModel={model}
              onTransferToQuickReply={handleTransferToQuickReply}
              onTransferToDraftRewriter={handleTransferToDraftRewriter}
            />
          )}
        </main>

        <Suspense fallback={null}>
          <ShortcutsDialog 
            isOpen={isShortcutsOpen}
            onClose={() => setIsShortcutsOpen(false)}
          />
        </Suspense>
      </div>
      </TooltipProvider>
    </ErrorBoundary>
  );
}
