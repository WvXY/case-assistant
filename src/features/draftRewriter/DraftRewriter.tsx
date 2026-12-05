import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { teamNameOf } from '@/src/lib/customization';
import { analyzeDraftForRewrite, rewriteDraftStream, type DraftAnalysisResult, type DraftReview } from '@/src/lib/gemini';
import { usePersistentState, type StorageCodec } from '@/src/hooks/usePersistentState';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import type { UserSettings } from '@/src/types';
import { CASE_PRESETS, CLIENT_PERSONAS, presetMatching, sampleDraft, wordCount, type CasePresetItem } from './data';
import type { AssessmentTab, ResizerKey, ResizerProps, ViewMode } from './types';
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

export function DraftRewriter({ selectedModel = DEFAULT_MODEL, userSettings }: DraftRewriterProps) {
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
      const stored = localStorage.getItem(STORAGE.draft);
      if (stored !== null && stored !== draftText) setDraftText(stored);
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
  const [activePresetId, setActivePresetId] = useState<string | null>('balanced');
  const activePreset = useMemo(() => CASE_PRESETS.find((p) => p.id === activePresetId) || null, [activePresetId]);
  const [clarityScore, setClarityScore] = useState(50);
  const [toneScore, setToneScore] = useState(50);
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

  // --- Client assessment ---
  const [selectedClientPersonaId, setSelectedClientPersonaId] = useState('tech_lead');
  const activeClientPersona = CLIENT_PERSONAS.find((p) => p.id === selectedClientPersonaId) || CLIENT_PERSONAS[0];
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<DraftAnalysisResult | null>(null);
  const [selectedSuggestions, setSelectedSuggestions] = useState<string[]>([]);
  const [assessmentTab, setAssessmentTab] = useState<AssessmentTab>('client');

  const handleAnalyzeDraft = useCallback(
    async (textToAnalyze?: string, personaRole?: string) => {
      const targetText = textToAnalyze || draftText;
      if (!targetText.trim()) {
        toast.error('Please enter or paste a draft to analyze.');
        return;
      }
      setIsAnalyzing(true);
      try {
        const result = await analyzeDraftForRewrite(targetText, selectedModel, personaRole || activeClientPersona.roleDescription);
        setAnalysisResult(result);
        setSelectedSuggestions([]); // the user picks suggestions explicitly
        setAssessmentTab('client');
        // Start the sliders from the draft's detected stance
        setClarityScore(result.clarityScore);
        setToneScore(result.toneScore);
        setActivePresetId(presetMatching(result.clarityScore, result.toneScore)?.id ?? null);
      } catch (error) {
        console.error('Draft analysis error:', error);
        toast.error('Failed to analyze draft. Please try again.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [draftText, selectedModel, activeClientPersona]
  );

  /** Adds one client requirement to the revision notes. */
  const handleAddDirectiveFromClient = (text: string, prefix = '') => {
    const formatted = prefix ? `- [Client Needs] ${prefix}: ${text}` : `- [Client Needs] ${text}`;
    setComments((prev) => {
      if (prev.includes(text)) {
        toast.info('Already in your notes');
        return prev;
      }
      toast.success('Added to notes');
      return prev.trim() ? `${prev.trim()}\n${formatted}` : formatted;
    });
  };

  /** Adds every include / exclude / missing item from the client assessment to the notes. */
  const handleApplyAllClientFeedback = () => {
    if (!analysisResult?.clientPersona) return;
    const { wantsIncluded, wantsExcluded, missingElements } = analysisResult.clientPersona;
    const itemsToAdd = [
      ...(wantsIncluded || []).map((item) => `- [Client Needs] Include in draft: ${item}`),
      ...(wantsExcluded || []).map((item) => `- [Client Needs] Exclude / tone down: ${item}`),
      ...(missingElements || []).map((item) => `- [Client Needs] Address missing gap: ${item}`),
    ];
    if (itemsToAdd.length === 0) {
      toast.info('No requests to add');
      return;
    }
    setComments((prev) => {
      const existing = prev.trim();
      const fresh = itemsToAdd.filter((d) => !existing.includes(d));
      if (fresh.length === 0) {
        toast.info('Already in your notes');
        return prev;
      }
      toast.success(`Added ${fresh.length} requests to notes`);
      return existing ? `${existing}\n${fresh.join('\n')}` : fresh.join('\n');
    });
  };

  // --- Rewrite ---
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewrittenText, setRewrittenText] = useState('');
  const [rewriteReview, setRewriteReview] = useState<DraftReview | null>(null);
  const [isEditingRewritten, setIsEditingRewritten] = useState(false);
  const [editedRewrittenText, setEditedRewrittenText] = useState('');
  const [activeViewMode, setActiveViewMode] = useState<ViewMode>('split');

  const originalWordCount = wordCount(draftText);
  const rewrittenWordCount = wordCount(isEditingRewritten ? editedRewrittenText : rewrittenText);
  const wordDifference =
    originalWordCount && rewrittenWordCount ? Math.round(((rewrittenWordCount - originalWordCount) / originalWordCount) * 100) : 0;

  const handleRewrite = async () => {
    if (!draftText.trim()) {
      toast.error('Add a draft first');
      return;
    }
    setIsRewriting(true);
    setRewrittenText('');
    setRewriteReview(null);
    setIsEditingRewritten(false);
    setActiveViewMode('split');
    try {
      await rewriteDraftStream(
        {
          draftText,
          clarityScore,
          toneScore,
          liabilityScore,
          reorderForFlow,
          selectedSuggestions,
          userComments: comments,
          detectedLanguage: analysisResult?.detectedLanguage || 'AUTO',
          model: selectedModel,
          casePresetDirective: activePreset ? activePreset.directive : '',
        },
        setRewrittenText,
        setRewriteReview
      );
    } catch (error) {
      console.error('Rewrite error:', error);
      toast.error('Failed to rewrite draft. Please try again.');
    } finally {
      setIsRewriting(false);
    }
  };

  const handleApplyAsNewBase = () => {
    setDraftText(isEditingRewritten ? editedRewrittenText : rewrittenText);
    setRewrittenText('');
    setIsEditingRewritten(false);
    setAnalysisResult(null);
    setSelectedSuggestions([]);
    setActiveViewMode('editor');
  };

  const handleLoadSample = () => {
    const sample = sampleDraft(teamNameOf(userSettings));
    setDraftText(sample);
    handleAnalyzeDraft(sample);
  };

  const handleClearDraft = () => {
    if (!draftText.trim()) return;
    if (window.confirm('Clear current draft text?')) {
      setDraftText('');
      setRewrittenText('');
      setAnalysisResult(null);
      setSelectedSuggestions([]);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied');
  };

  const showComparison = (rewrittenText || isRewriting) && activeViewMode === 'split';

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 w-full bg-transparent text-zinc-900 dark:text-zinc-100 overflow-hidden">
      <RewriterHeader
        draftText={draftText}
        handleClearDraft={handleClearDraft}
        handleLoadSample={handleLoadSample}
        isAnalyzing={isAnalyzing}
        isRewriting={isRewriting}
      />

      <div
        ref={mainContainerRef}
        className="flex-1 flex flex-col md:flex-row min-h-0 min-w-0 overflow-y-auto md:overflow-hidden relative gap-2 md:gap-0"
      >
        {/* Workspace: editor + assessment, or the before/after comparison */}
        <div className="md:flex-1 min-w-0 flex flex-col md:h-full shrink-0 md:shrink md:overflow-hidden">
          {showComparison ? (
            <ComparisonView
              comparisonRef={comparisonRef}
              comparisonSplit={comparisonSplit}
              draftText={draftText}
              editedRewrittenText={editedRewrittenText}
              handleApplyAsNewBase={handleApplyAsNewBase}
              handleCopy={handleCopy}
              isEditingRewritten={isEditingRewritten}
              isLargeScreen={isLargeScreen}
              isRewriting={isRewriting}
              originalWordCount={originalWordCount}
              resizer={resizer('comparison')}
              rewrittenText={rewrittenText}
              review={rewriteReview}
              rewrittenWordCount={rewrittenWordCount}
              selectedModel={selectedModel}
              setActiveViewMode={setActiveViewMode}
              setEditedRewrittenText={setEditedRewrittenText}
              setIsEditingRewritten={setIsEditingRewritten}
              setRewrittenText={setRewrittenText}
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
                      analysisResult={analysisResult}
                      draftText={draftText}
                      handleAnalyzeDraft={handleAnalyzeDraft}
                      isAnalyzing={isAnalyzing}
                      lastSavedTime={lastSavedTime}
                      originalWordCount={originalWordCount}
                      setAnalysisResult={setAnalysisResult}
                      setDraftText={setDraftText}
                    />
                  ),
                }}
                right={{
                  label: "Customer's view",
                  revealOn: isAnalyzing,
                  content: (
                    <AssessmentPanel
                      analysisResult={analysisResult}
                      assessmentPanelWidth={assessmentPanelWidth}
                      assessmentTab={assessmentTab}
                      draftText={draftText}
                      handleAnalyzeDraft={handleAnalyzeDraft}
                      isAnalyzing={isAnalyzing}
                      isWideScreen={isWideScreen}
                      selectedClientPersonaId={selectedClientPersonaId}
                      setAssessmentTab={setAssessmentTab}
                      setSelectedClientPersonaId={setSelectedClientPersonaId}
                      perspectiveProps={{ activeClientPersona, handleAddDirectiveFromClient, handleApplyAllClientFeedback }}
                      scoresProps={{ selectedSuggestions, setSelectedSuggestions }}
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
            handleRewrite={handleRewrite}
            handleToggleStyleMinimized={setIsStyleMinimized}
            isRewriting={isRewriting}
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
              handleRewrite={handleRewrite}
              handleSelectPreset={handleSelectPreset}
              handleToggleStyleMinimized={setIsStyleMinimized}
              isLargeScreen={isLargeScreen}
              isMediumScreen={isMediumScreen}
              isRewriting={isRewriting}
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
