import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { teamNameOf } from '@/src/lib/customization';
import { useDraftSkills } from './skills/useDraftSkills';
import { rewriteNotes } from './skills/library';
import { useRewrite } from './useRewrite';
import { usePersistentState, type StorageCodec } from '@/src/hooks/usePersistentState';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import type { UserSettings } from '@/src/types';
import { CASE_PRESETS, presetMatching, sampleDraft, wordCount, type CasePresetItem } from './data';
import type { ResizerKey, ResizerProps } from './types';
import { PanelResizer } from './PanelResizer';
import { RewriterHeader } from './RewriterHeader';
import { ComparisonView } from './ComparisonView';
import { DraftEditorCard } from './DraftEditorCard';
import { AssessmentPanel } from './AssessmentPanel';
import { StyleRail } from './StyleRail';
import { StylePanel } from './StylePanel';

export { CASE_PRESETS, CLIENT_PERSONAS } from './data';
export type { CasePresetItem, ClientPersonaOption } from './data';

interface DraftRewriterProps {
  selectedModel?: string;
  userSettings?: UserSettings;
  onTransferToFactChecker: (text: string, autoRun?: boolean) => void;
}

const STORAGE = {
  draft: 'draft_rewriter_text',
  comments: 'draft_rewriter_comments',
  minimized: 'draft_rewriter_style_minimized',
  styleWidth: 'draft_rewriter_style_width',
  assessmentWidth: 'draft_rewriter_assessment_width',
  comparisonSplit: 'draft_rewriter_comparison_split',
};

const DEFAULT_STYLE_PANEL_WIDTH = 360;
const DEFAULT_ASSESSMENT_PANEL_WIDTH = 420;
const DEFAULT_COMPARISON_SPLIT = 50;

/** Stored number, accepted only within [min, max]. */
const rangeCodec = (min: number, max: number): StorageCodec<number> => ({
  parse: (raw) => {
    const n = Number(raw);
    return raw && !Number.isNaN(n) && n >= min && n <= max ? n : undefined;
  },
  serialize: String,
});
const panelWidthCodec = rangeCodec(260, 700);
const splitCodec = rangeCodec(20, 80);

function initialTone(value?: number) {
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : 50;
}

export function DraftRewriter({ selectedModel = DEFAULT_MODEL, userSettings, onTransferToFactChecker }: DraftRewriterProps) {
  // --- Draft & notes (saved) ---
  const [draftText, setDraftText] = usePersistentState(STORAGE.draft, '');
  const [comments, setComments] = usePersistentState(STORAGE.comments, '');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  useEffect(() => {
    if (draftText.trim() || comments.trim()) {
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
  }, [draftText, comments]);

  // Pick up a draft written by another tab or another tool (e.g. "Import to Rewriter")
  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const stored = localStorage.getItem(STORAGE.draft);
        if (stored !== null && stored !== draftText) setDraftText(stored);
      } catch { /* Storage may be unavailable in private browsing. */ }
    };
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('focus', syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener('focus', syncFromStorage);
    };
  }, [draftText, setDraftText]);

  // --- Layout ---
  const [isStyleMinimized, setIsStyleMinimized] = usePersistentState(STORAGE.minimized, false);
  const [stylePanelWidth, setStylePanelWidth] = usePersistentState(STORAGE.styleWidth, DEFAULT_STYLE_PANEL_WIDTH, panelWidthCodec);
  const [assessmentPanelWidth, setAssessmentPanelWidth] = usePersistentState(STORAGE.assessmentWidth, DEFAULT_ASSESSMENT_PANEL_WIDTH, panelWidthCodec);
  const [comparisonSplit, setComparisonSplit] = usePersistentState(STORAGE.comparisonSplit, DEFAULT_COMPARISON_SPLIT, splitCodec);
  const isWideScreen = useMinWidth(1280); // room for draft, assessment and style side by side
  const isLargeScreen = useMinWidth(1024);
  const isMediumScreen = useMinWidth(768); // below this everything stacks into one column
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const draftingSplitRef = useRef<HTMLDivElement>(null);
  const comparisonRef = useRef<HTMLDivElement>(null);
  const [activeDrag, setActiveDrag] = useState<ResizerKey | null>(null);

  useEffect(() => {
    if (!activeDrag) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (activeDrag === 'comparison') {
        if (!comparisonRef.current) return;
        const rect = comparisonRef.current.getBoundingClientRect();
        const pct = ((e.clientX - rect.left) / rect.width) * 100;
        setComparisonSplit(Math.max(25, Math.min(75, Math.round(pct))));
        return;
      }
      // Side panels are sized in px from the container's right edge
      const container = activeDrag === 'style' ? mainContainerRef.current : draftingSplitRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const minW = 280;
      const maxW = Math.max(minW, Math.min(650, rect.width - (activeDrag === 'style' ? 320 : 300)));
      const width = Math.max(minW, Math.min(maxW, rect.right - e.clientX));
      (activeDrag === 'style' ? setStylePanelWidth : setAssessmentPanelWidth)(width);
    };
    const handleMouseUp = () => setActiveDrag(null);

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [activeDrag, setComparisonSplit, setStylePanelWidth, setAssessmentPanelWidth]);

  const resizer = (key: ResizerKey): ResizerProps => {
    const config = {
      comparison: { breakpoint: 'md', title: 'Drag to resize comparison panes (Double-click to reset 50/50)', reset: () => setComparisonSplit(DEFAULT_COMPARISON_SPLIT) },
      assessment: { breakpoint: 'xl', title: 'Drag to resize Assessment card (Double-click to reset)', reset: () => setAssessmentPanelWidth(DEFAULT_ASSESSMENT_PANEL_WIDTH) },
      style: { breakpoint: 'md', title: 'Drag to resize Style Controls (Double-click to reset)', reset: () => setStylePanelWidth(DEFAULT_STYLE_PANEL_WIDTH) },
    } as const;
    const c = config[key];
    return {
      active: activeDrag === key,
      breakpoint: c.breakpoint,
      title: c.title,
      onMouseDown: (e) => {
        e.preventDefault();
        setActiveDrag(key);
      },
      onDoubleClick: c.reset,
    };
  };

  // --- Stance: preset and sliders ---
  const [clarityScore, setClarityScore] = useState(() => initialTone(userSettings?.defaultDirectness));
  const [toneScore, setToneScore] = useState(() => initialTone(userSettings?.defaultEmpathy));
  const [activePresetId, setActivePresetId] = useState<string | null>(() => presetMatching(clarityScore, toneScore, 50)?.id ?? null);
  const activePreset = useMemo(() => CASE_PRESETS.find((p) => p.id === activePresetId) || null, [activePresetId]);
  const [liabilityScore, setLiabilityScore] = useState(50);
  const [reorderForFlow, setReorderForFlow] = useState(true);

  const handleSelectPreset = (preset: CasePresetItem) => {
    setActivePresetId(preset.id);
    setClarityScore(preset.clarity);
    setToneScore(preset.tone);
    setLiabilityScore(preset.liability ?? 50);
  };
  /** Moving a slider keeps a preset selected only if all three values still match it. */
  const setSliders = (clarity: number, tone: number, liability: number) => {
    setClarityScore(clarity);
    setToneScore(tone);
    setLiabilityScore(liability);
    setActivePresetId(presetMatching(clarity, tone, liability)?.id ?? null);
  };

  const toggleDirective = (directive: string) => {
    setComments((prev) => {
      if (prev.includes(directive)) {
        return prev
          .split('\n')
          .filter((line) => line.trim() !== `- ${directive}` && line.trim() !== directive)
          .join('\n')
          .trim();
      }
      const formatted = `- ${directive}`;
      return prev.trim() ? `${prev.trim()}\n${formatted}` : formatted;
    });
  };

  const checks = useDraftSkills(draftText, selectedModel, userSettings);
  const rewrite = useRewrite(draftText, selectedModel);
  const originalWordCount = wordCount(draftText);
  const rewrittenWordCount = wordCount(rewrite.text);
  const wordDifference = originalWordCount && rewrittenWordCount
    ? Math.round(((rewrittenWordCount - originalWordCount) / originalWordCount) * 100) : 0;

  function addNotes(...notes: string[]) {
    const lines = [...new Set(notes.map((note) => `- ${note}`))].filter((line) => !comments.includes(line));
    if (!lines.length) return toast.info('Already in your notes');
    setComments([comments.trim(), ...lines].filter(Boolean).join('\n'));
    toast.success('Added to notes');
  }

  function handleApplyAllClientFeedback() {
    const persona = checks.review?.clientPersona;
    if (!persona) return;
    addNotes(
      ...persona.wantsIncluded.map((item) => `Include in draft: ${item}`),
      ...persona.wantsExcluded.map((item) => `Exclude or tone down: ${item}`),
      ...persona.missingElements.map((item) => `Clarify missing gap: ${item}`),
    );
  }

  function startRewrite(background = false) {
    return rewrite.start({
      clarityScore, toneScore, liabilityScore, reorderForFlow,
      selectedSuggestions: checks.suggestions,
      userComments: rewriteNotes(comments, checks.library),
      detectedLanguage: checks.review?.detectedLanguage || 'AUTO',
      casePresetDirective: activePreset?.directive ?? '',
    }, background);
  }

  const canRun = !!draftText.trim() && !checks.selectedBusy && !(checks.library.parallelRewrite && rewrite.running);
  function runSelected() {
    if (!canRun) return;
    checks.selected.forEach((skill) => checks.run(skill));
    if (checks.library.parallelRewrite) startRewrite(true);
  }

  function handleApplyAsNewBase() {
    if (!rewrite.text.trim() || rewrite.running) return;
    setDraftText(rewrite.text);
    rewrite.reset();
  }

  function handleClearDraft() {
    if (draftText.trim() && window.confirm('Clear current draft text?')) setDraftText('');
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied');
    } catch {
      toast.error('Could not copy. Select the text to copy it manually.');
    }
  }

  const factText = rewrite.show ? rewrite.text : draftText;
  return (
    <div className="flex-1 flex flex-col h-full min-h-0 w-full bg-transparent text-foreground overflow-hidden">
      <RewriterHeader
        draftText={draftText}
        handleClearDraft={handleClearDraft}
        handleLoadSample={() => setDraftText(sampleDraft(teamNameOf(userSettings)))}
        comparing={rewrite.show}
        onFactCheck={factText.trim() ? () => onTransferToFactChecker(factText, true) : undefined}
        isAnalyzing={checks.busy}
        isRewriting={rewrite.running}
      />

      <div
        ref={mainContainerRef}
        className="flex-1 flex flex-col md:flex-row min-h-0 min-w-0 overflow-y-auto md:overflow-hidden relative gap-2 md:gap-0"
      >
        {/* Workspace: editor + assessment, or the before/after comparison */}
        <div className="md:flex-1 min-w-0 flex flex-col md:h-full shrink-0 md:shrink md:overflow-hidden">
          {rewrite.show ? (
            <ComparisonView
              comparisonRef={comparisonRef}
              comparisonSplit={comparisonSplit}
              draftText={draftText}
              handleApplyAsNewBase={handleApplyAsNewBase}
              handleCopy={handleCopy}
              isLargeScreen={isLargeScreen}
              isRewriting={rewrite.running}
              originalWordCount={originalWordCount}
              resizer={resizer('comparison')}
              rewrittenText={rewrite.text}
              review={rewrite.review}
              rewrittenWordCount={rewrittenWordCount}
              selectedModel={selectedModel}
              onBack={() => rewrite.setShow(false)}
              setRewrittenText={rewrite.setText}
              wordDifference={wordDifference}
            />
          ) : (
            <div
              ref={draftingSplitRef}
              className="flex-1 flex flex-col xl:flex-row md:h-full min-h-0 md:overflow-y-auto xl:overflow-hidden relative gap-2 xl:gap-0"
            >
              <PanelPair
                storageKey={MINIMIZED_PANEL_KEYS.draftRewriter}
                sideBySideFrom={1280}
                handle={<PanelResizer {...resizer('assessment')} />}
                left={{
                  label: 'Your draft',
                  revealOn: draftText,
                  content: (
                    <DraftEditorCard
                      draftText={draftText}
                      lastSavedTime={lastSavedTime}
                      originalWordCount={originalWordCount}
                      setDraftText={setDraftText}
                      onRun={runSelected}
                      canRun={canRun}
                      count={checks.selected.length}
                      running={checks.selectedBusy}
                      onShowRewrite={rewrite.text || rewrite.running ? () => rewrite.setShow(true) : undefined}
                      isRewriting={rewrite.running}
                    />
                  ),
                }}
                right={{
                  label: 'Review skills',
                  revealOn: checks.busy,
                  content: (
                    <AssessmentPanel
                      checks={checks}
                      assessmentPanelWidth={assessmentPanelWidth}
                      draftText={draftText}
                      isWideScreen={isWideScreen}
                      onAddNote={addNotes}
                      onApply={setDraftText}
                      onUseStyle={(clarity, tone) => setSliders(clarity, tone, liabilityScore)}
                      onRun={runSelected}
                      canRun={canRun}
                      perspectiveProps={{
                        activeClientPersona: checks.persona,
                        handleAddDirectiveFromClient: (text, prefix) => addNotes(prefix ? `${prefix}: ${text}` : text),
                        handleApplyAllClientFeedback,
                      }}
                    />
                  ),
                }}
              />
            </div>
          )}
        </div>

        {/* Style controls: a narrow rail when minimized, else the resizable panel */}
        {isStyleMinimized ? (
          <StyleRail
            draftText={draftText}
            handleRewrite={() => startRewrite()}
            handleToggleStyleMinimized={setIsStyleMinimized}
            isRewriting={rewrite.running}
          />
        ) : (
          <>
            <PanelResizer {...resizer('style')} />
            <StylePanel
              activePresetId={activePresetId}
              clarityScore={clarityScore}
              comments={comments}
              draftText={draftText}
              handleClarityChange={(v) => setSliders(v, toneScore, liabilityScore)}
              handleToneChange={(v) => setSliders(clarityScore, v, liabilityScore)}
              handleLiabilityChange={(v) => setSliders(clarityScore, toneScore, v)}
              handleRewrite={() => startRewrite()}
              handleSelectPreset={handleSelectPreset}
              handleToggleStyleMinimized={setIsStyleMinimized}
              isLargeScreen={isLargeScreen}
              isMediumScreen={isMediumScreen}
              isRewriting={rewrite.running}
              liabilityScore={liabilityScore}
              reorderForFlow={reorderForFlow}
              setComments={setComments}
              setReorderForFlow={setReorderForFlow}
              stylePanelWidth={stylePanelWidth}
              toggleDirective={toggleDirective}
              toneScore={toneScore}
              userSettings={userSettings}
            />
          </>
        )}
      </div>
    </div>
  );
}
