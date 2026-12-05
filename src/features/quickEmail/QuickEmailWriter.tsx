import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useCallback, useEffect, useRef, useState } from 'react';
import { History, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { teamNameOf } from '@/src/lib/customization';
import { generateQuickEmailVariantsStream, type QuickVariantId } from '@/src/lib/gemini';
import { PageHeader } from '@/src/components/PageHeader';
import { Button } from '@/src/components/ui/button';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { jsonCodec, usePersistentState } from '@/src/hooks/usePersistentState';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import { clamp, percentWithin, useDragResize } from '@/src/hooks/useDragResize';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import type { LanguageType, UserSettings } from '@/src/types';
import { HistoryDrawer } from './HistoryDrawer';
import { InputPanel } from './InputPanel';
import { OutputPanel, type CopyTarget } from './OutputPanel';
import { EMPTY_VARIANTS, splitInternalNote, type QuickGenerationHistoryItem, type VariantReviews, type VariantTexts } from './types';

export type { QuickGenerationHistoryItem } from './types';

interface QuickEmailWriterProps {
  selectedModel?: string;
  onTransferToDraftRewriter?: (draftText: string) => void;
  onTransferToFactChecker?: (text: string, autoRun?: boolean) => void;
  userSettings?: UserSettings;
}

const MAX_HISTORY = 3;
const STORAGE = {
  previousEmail: 'tsr_quick_prev_email',
  notes: 'tsr_quick_notes',
  directness: 'tsr_quick_directness',
  empathy: 'tsr_quick_empathy',
  history: 'tsr_quick_history',
  leftWidth: 'tsr_quick_split_left_width',
  leftTopHeight: 'tsr_quick_split_left_top_height',
  rightTopHeight: 'tsr_quick_split_right_top_height',
};

const historyCodec = jsonCodec<QuickGenerationHistoryItem[]>((v) => (Array.isArray(v) ? v.slice(0, MAX_HISTORY) : undefined));

const NOT_STREAMING: Record<QuickVariantId, boolean> = { DIRECT: false, BALANCED: false, EMPATHETIC: false };
const ALL_STREAMING: Record<QuickVariantId, boolean> = { DIRECT: true, BALANCED: true, EMPATHETIC: true };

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
  const [directness, setDirectness] = usePersistentState(STORAGE.directness, 50);
  const [empathy, setEmpathy] = usePersistentState(STORAGE.empathy, 50);
  const [language, setLanguage] = useState<LanguageType>('AUTO');
  const [isPreviousEmailExpanded, setIsPreviousEmailExpanded] = useState(() => Boolean(previousEmail.trim()));

  // Output: three tone versions
  const [selectedVariantId, setSelectedVariantId] = useState<QuickVariantId>('BALANCED');
  const [variantTexts, setVariantTexts] = useState<VariantTexts>(EMPTY_VARIANTS);
  const [variantReviews, setVariantReviews] = useState<VariantReviews>({});
  const [streamingVariants, setStreamingVariants] = useState(NOT_STREAMING);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const { copied: copiedType, copy } = useCopyFeedback<CopyTarget>();

  // History of the last three generations
  const [history, setHistory] = usePersistentState(STORAGE.history, [] as QuickGenerationHistoryItem[], historyCodec);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);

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
      setVariantTexts(EMPTY_VARIANTS);
      setVariantReviews({});
    };
    const handleLoadQuickReply = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.previousEmail !== undefined) {
        setPreviousEmail(detail.previousEmail);
        setIsPreviousEmailExpanded(Boolean(detail.previousEmail));
      }
      if (detail?.quickNotes !== undefined) setQuickNotes(detail.quickNotes);
    };

    window.addEventListener('tsr:new-quick-reply', handleNewQuickReply);
    window.addEventListener('tsr:load-quick-reply', handleLoadQuickReply);
    return () => {
      window.removeEventListener('tsr:new-quick-reply', handleNewQuickReply);
      window.removeEventListener('tsr:load-quick-reply', handleLoadQuickReply);
    };
  }, [setPreviousEmail, setQuickNotes]);

  const userNameFor = useCallback(
    (lang: LanguageType) => {
      if (lang !== 'AUTO' && userSettings?.names?.[lang]?.trim()) return userSettings.names[lang]!.trim();
      if (userSettings?.names?.EN?.trim()) return userSettings.names.EN.trim();
      return teamNameOf(userSettings);
    },
    [userSettings?.names, userSettings?.teamName] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleRestoreHistoryItem = (item: QuickGenerationHistoryItem) => {
    setPreviousEmail(item.previousEmail);
    setQuickNotes(item.quickNotes);
    if (typeof item.directness === 'number') setDirectness(item.directness);
    if (typeof item.empathy === 'number') setEmpathy(item.empathy);
    setLanguage(item.language);
    setVariantReviews({});
    if (item.variantTexts) {
      setVariantTexts(item.variantTexts);
    } else if (item.outputEmail) {
      setVariantTexts({ DIRECT: item.outputEmail, BALANCED: item.outputEmail, EMPATHETIC: item.outputEmail });
    }
    if (item.selectedVariantId) setSelectedVariantId(item.selectedVariantId);
    setSelectedHistoryId(item.id);
  };

  const handleClearHistory = () => {
    setHistory([]);
    setSelectedHistoryId(null);
    toast.info('Cleared generation history.');
  };

  const handleGenerate = async () => {
    if (!quickNotes.trim()) {
      toast.info('Add your notes first');
      return;
    }

    setIsGenerating(true);
    setStreamingVariants(ALL_STREAMING);
    setVariantTexts(EMPTY_VARIANTS);
    setVariantReviews({});
    const accumulated: VariantTexts = { ...EMPTY_VARIANTS };

    try {
      await generateQuickEmailVariantsStream({
        previousEmail,
        quickNotes,
        directness,
        empathy,
        language,
        userName: userNameFor(language),
        userNamesByLanguage: userSettings?.names,
        model: selectedModel,
        onVariantChunk: (variantId, text) => {
          accumulated[variantId] = text;
          setVariantTexts((prev) => ({ ...prev, [variantId]: text }));
        },
        onVariantReview: (variantId, review) => setVariantReviews((prev) => ({ ...prev, [variantId]: review })),
      });

      if (Object.values(accumulated).some((t) => t.trim().length > 0)) {
        const newItem: QuickGenerationHistoryItem = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          previousEmail,
          quickNotes,
          directness,
          empathy,
          language,
          outputEmail: accumulated[selectedVariantId] || accumulated.BALANCED || Object.values(accumulated)[0] || '',
          selectedVariantId,
          variantTexts: accumulated,
        };
        setSelectedHistoryId(newItem.id);
        setHistory((prev) => [newItem, ...prev.filter((item) => item.id !== newItem.id)].slice(0, MAX_HISTORY));
      }
    } catch (err: any) {
      console.error('[QuickEmailWriter] Error:', err);
      toast.error(err?.message || 'Failed to generate quick email variants. Please try again.');
    } finally {
      setIsGenerating(false);
      setStreamingVariants(NOT_STREAMING);
    }
  };

  const handleCopy = (type: CopyTarget) => {
    const outputEmail = variantTexts[selectedVariantId] || '';
    const { email, note } = splitInternalNote(outputEmail);
    const text = type === 'body' ? email : type === 'note' ? note : outputEmail;
    if (!text) return;
    const label = type === 'body' ? 'Email Body' : type === 'note' ? 'Internal Note' : 'Full Output';
    copy(text, `Copied ${label} to clipboard!`, type);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent overflow-y-auto">
      <PageHeader title="Quick Reply" description="Turn rough notes into three ready-to-send replies.">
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
        <HistoryDrawer history={history} selectedId={selectedHistoryId} onRestore={handleRestoreHistoryItem} onClear={handleClearHistory} />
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
                onGenerate={handleGenerate}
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
                variantTexts={variantTexts}
                review={variantReviews[selectedVariantId]}
                streamingVariants={streamingVariants}
                selectedVariantId={selectedVariantId}
                onSelectVariant={setSelectedVariantId}
                onChangeSelectedText={(text) => setVariantTexts((prev) => ({ ...prev, [selectedVariantId]: text }))}
                isGenerating={isGenerating}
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
