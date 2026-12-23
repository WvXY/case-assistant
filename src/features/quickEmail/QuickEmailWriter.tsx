import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useEffect, useRef, useState } from 'react';
import { History, Plus } from 'lucide-react';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { internalNoteTemplateOf } from '@/src/lib/customization';
import { PageHeader } from '@/src/components/PageHeader';
import { Button } from '@/src/components/ui/button';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import { clamp, percentWithin, useDragResize } from '@/src/hooks/useDragResize';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import type { LanguageType, UserSettings } from '@/src/types';
import { HistoryDrawer } from './HistoryDrawer';
import { InputPanel } from './InputPanel';
import { OutputPanel, type CopyTarget } from './OutputPanel';
import { splitInternalNote, type QuickGenerationHistoryItem } from './types';
import { replyLanguage, toneValue } from './history';
import { useQuickReplies } from './useQuickReplies';

export type { QuickGenerationHistoryItem } from './types';

interface QuickEmailWriterProps {
  selectedModel?: string;
  onTransferToDraftRewriter?: (draftText: string) => void;
  onTransferToFactChecker?: (text: string, autoRun?: boolean) => void;
  userSettings?: UserSettings;
}

const STORAGE = {
  previousEmail: 'tsr_quick_prev_email',
  notes: 'tsr_quick_notes',
  directness: 'tsr_quick_directness',
  empathy: 'tsr_quick_empathy',
  leftWidth: 'tsr_quick_split_left_width',
  leftTopHeight: 'tsr_quick_split_left_top_height',
  rightTopHeight: 'tsr_quick_split_right_top_height',
};

type SplitKey = 'left-right' | 'left-top-bottom' | 'right-top-bottom';

export function QuickEmailWriter({
  selectedModel = DEFAULT_MODEL,
  onTransferToDraftRewriter,
  onTransferToFactChecker,
  userSettings,
}: QuickEmailWriterProps) {
  // Inputs (saved in localStorage)
  const [previousEmail, setPreviousEmail] = usePersistentState(STORAGE.previousEmail, '');
  const [quickNotes, setQuickNotes] = usePersistentState(STORAGE.notes, '');
  const [directness, setDirectness] = usePersistentState(STORAGE.directness, toneValue(userSettings?.defaultDirectness, 50));
  const [empathy, setEmpathy] = usePersistentState(STORAGE.empathy, toneValue(userSettings?.defaultEmpathy, 50));
  const [language, setLanguage] = useState<LanguageType>(() => replyLanguage(userSettings?.defaultLanguage));
  const [isPreviousEmailExpanded, setIsPreviousEmailExpanded] = useState(() => Boolean(previousEmail.trim()));
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const { copied: copiedType, copy } = useCopyFeedback<CopyTarget>();
  const { session, isGenerating, canRegenerate, generate, select, edit, history, selectedHistoryId, clearHistory, reset } = useQuickReplies(
    { previousEmail, quickNotes, directness, empathy, language }, selectedModel, userSettings
  );

  // Resizable panels
  const workspaceRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMinWidth(768);
  const [leftWidthPercent, setLeftWidthPercent] = usePersistentState(STORAGE.leftWidth, 42);
  const [leftTopHeightPercent, setLeftTopHeightPercent] = usePersistentState(STORAGE.leftTopHeight, 32);
  const [rightTopHeightPercent, setRightTopHeightPercent] = usePersistentState(STORAGE.rightTopHeight, 58);

  const { handleProps } = useDragResize<SplitKey>((key, pos) => {
    if (key === 'left-right') {
      const pct = percentWithin(workspaceRef.current, pos, 'x');
      if (pct !== null) setLeftWidthPercent(clamp(pct, 20, 75));
    } else if (key === 'left-top-bottom') {
      const pct = percentWithin(leftPanelRef.current, pos, 'y');
      if (pct !== null) setLeftTopHeightPercent(clamp(pct, 15, 85));
    } else {
      const pct = percentWithin(rightPanelRef.current, pos, 'y');
      if (pct !== null) setRightTopHeightPercent(clamp(pct, 20, 85));
    }
  });

  // "New reply" and "load reply" events from the header and app shell
  useEffect(() => {
    const handleNewQuickReply = () => {
      setPreviousEmail('');
      setQuickNotes('');
      setIsPreviousEmailExpanded(false);
      setIsCompareMode(false);
      reset();
    };
    const handleLoadQuickReply = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (typeof detail?.previousEmail !== 'string' && typeof detail?.quickNotes !== 'string') return;
      reset();
      setIsCompareMode(false);
      if (typeof detail.previousEmail === 'string') {
        setPreviousEmail(detail.previousEmail);
        setIsPreviousEmailExpanded(Boolean(detail.previousEmail));
      }
      if (typeof detail.quickNotes === 'string') setQuickNotes(detail.quickNotes);
    };

    window.addEventListener('tsr:new-quick-reply', handleNewQuickReply);
    window.addEventListener('tsr:load-quick-reply', handleLoadQuickReply);
    return () => {
      window.removeEventListener('tsr:new-quick-reply', handleNewQuickReply);
      window.removeEventListener('tsr:load-quick-reply', handleLoadQuickReply);
    };
  }, [reset, setPreviousEmail, setQuickNotes]);

  const handleRestoreHistoryItem = (item: QuickGenerationHistoryItem) => {
    setPreviousEmail(item.previousEmail);
    setIsPreviousEmailExpanded(!!item.previousEmail.trim());
    setQuickNotes(item.quickNotes);
    setDirectness(item.directness ?? 50);
    setEmpathy(item.empathy ?? 50);
    setLanguage(item.language);
    setIsCompareMode(false);
    reset(item);
  };

  const handleCopy = (type: CopyTarget) => {
    const outputEmail = session.replies[session.selected].text;
    const { email, note } = splitInternalNote(outputEmail);
    const text = type === 'body' ? email : type === 'note' ? note : outputEmail;
    if (!text.trim()) return;
    const label = type === 'body' ? 'Email Body' : type === 'note' ? 'Internal Note' : 'Full Output';
    copy(text.trim(), `Copied ${label} to clipboard!`, type);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent overflow-y-auto">
      <PageHeader title="Quick Reply" description="Write three reply lengths with the same tone.">
        <Button variant="outline" onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory}>
          <History />
          History{history.length > 0 && ` (${history.length})`}
        </Button>
        <Button variant="outline" onClick={() => window.dispatchEvent(new CustomEvent('tsr:new-quick-reply'))}>
          <Plus />
          New reply
        </Button>
      </PageHeader>

      {showHistory && (
        <HistoryDrawer history={history} selectedId={selectedHistoryId} onRestore={handleRestoreHistoryItem} onClear={clearHistory} />
      )}

      <div ref={workspaceRef} className="flex-1 flex flex-col md:flex-row p-0 w-full min-h-[580px] gap-3 md:gap-0">
        <PanelPair
          storageKey={MINIMIZED_PANEL_KEYS.quickReply}
          sideBySideFrom={768}
          handle={<ResizeHandle orientation="col" title="Drag to resize" {...handleProps('left-right')} />}
          left={{
            label: 'Your notes',
            revealOn: previousEmail + quickNotes,
            content: (
              <InputPanel
                ref={leftPanelRef}
                width={isDesktop ? `${leftWidthPercent}%` : '100%'}
                previousEmail={previousEmail}
                onPreviousEmailChange={setPreviousEmail}
                isPreviousEmailExpanded={isPreviousEmailExpanded}
                onPreviousEmailExpandedChange={setIsPreviousEmailExpanded}
                quickNotes={quickNotes}
                onQuickNotesChange={setQuickNotes}
                directness={directness}
                onDirectnessChange={setDirectness}
                empathy={empathy}
                onEmpathyChange={setEmpathy}
                language={language}
                onLanguageChange={setLanguage}
                isGenerating={isGenerating}
                onGenerate={() => generate()}
                topHeightPercent={leftTopHeightPercent}
                resizeHandleProps={handleProps('left-top-bottom')}
              />
            ),
          }}
          right={{
            label: 'Replies',
            revealOn: isGenerating || selectedHistoryId,
            content: (
              <OutputPanel
                ref={rightPanelRef}
                width={isDesktop ? `${100 - leftWidthPercent}%` : '100%'}
                model={selectedModel}
                replies={session.replies}
                selectedVariantId={session.selected}
                onSelectVariant={select}
                onChangeSelectedText={edit}
                onRegenerate={generate}
                canRegenerate={canRegenerate}
                internalNoteTemplate={internalNoteTemplateOf(userSettings)}
                isCompareMode={isCompareMode}
                onCompareModeChange={setIsCompareMode}
                copiedType={copiedType}
                onCopy={handleCopy}
                topHeightPercent={rightTopHeightPercent}
                resizeHandleProps={handleProps('right-top-bottom')}
                onTransferToDraftRewriter={onTransferToDraftRewriter}
                onTransferToFactChecker={onTransferToFactChecker}
              />
            ),
          }}
        />
      </div>
    </div>
  );
}
