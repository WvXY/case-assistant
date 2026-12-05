import type { ViewMode, ResizerProps } from './types';
import { ArrowLeft, Copy, RotateCcw } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Textarea } from '@/src/components/ui/textarea';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import type { DraftReview } from '@/src/lib/gemini';
import { DraftReviewNotice } from '@/src/components/DraftReviewNotice';
import { AiWritingCheck } from '@/src/components/AiWritingCheck';
import { renderTextWithLinks } from '@/src/components/RichChatInput';
import { PanelResizer } from './PanelResizer';

interface ComparisonViewProps {
  comparisonRef: React.RefObject<HTMLDivElement | null>;
  comparisonSplit: number;
  draftText: string;
  editedRewrittenText: string;
  handleApplyAsNewBase: () => void;
  handleCopy: (text: string) => void;
  isEditingRewritten: boolean;
  isLargeScreen: boolean;
  isRewriting: boolean;
  originalWordCount: number;
  resizer: ResizerProps;
  rewrittenText: string;
  review: DraftReview | null;
  rewrittenWordCount: number;
  selectedModel: string;
  setActiveViewMode: (mode: ViewMode) => void;
  setEditedRewrittenText: (text: string) => void;
  setIsEditingRewritten: (editing: boolean) => void;
  setRewrittenText: (text: string) => void;
  wordDifference: number;
}

/** Original and rewritten drafts side by side, with edit, copy and apply-as-base. */
export function ComparisonView({
  comparisonRef,
  comparisonSplit,
  draftText,
  editedRewrittenText,
  handleApplyAsNewBase,
  handleCopy,
  isEditingRewritten,
  isLargeScreen,
  isRewriting,
  originalWordCount,
  resizer,
  rewrittenText,
  review,
  rewrittenWordCount,
  selectedModel,
  setActiveViewMode,
  setEditedRewrittenText,
  setIsEditingRewritten,
  setRewrittenText,
  wordDifference,
}: ComparisonViewProps) {
  return (
    <div className="flex-1 flex flex-col h-[75vh] md:h-full min-h-[420px] md:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">

      <div className="px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span className="text-sm font-medium">
          Before and after{' '}
          <span className="font-normal text-muted-foreground">
            ({wordDifference > 0 ? '+' : ''}
            {wordDifference}% words)
          </span>
        </span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setActiveViewMode('editor')}>
            <ArrowLeft />
            Back to draft
          </Button>
          <Button variant="outline" onClick={handleApplyAsNewBase} title="Replace your draft with this version and keep editing">
            <RotateCcw />
            Use as new draft
          </Button>
          <Button onClick={() => handleCopy(isEditingRewritten ? editedRewrittenText : rewrittenText)}>
            <Copy />
            Copy
          </Button>
        </div>
      </div>

      {isRewriting && !rewrittenText ? (
        <AIAnalyzingIndicator title="Rewriting your draft" subtitle="Applying your tone and instructions." />
      ) : (
        /* Resizable Side-by-Side Comparison Panes */
        <div 
          ref={comparisonRef} 
          className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden relative"
        >

          {/* Left Pane: Original Draft */}
          <div 
            style={{ width: isLargeScreen ? `${comparisonSplit}%` : '100%' }}
            className="flex flex-col h-full min-h-0 bg-card overflow-hidden"
          >
            <div className="px-3 py-2 border-b border-border flex items-center justify-between text-xs font-medium text-muted-foreground shrink-0">
              <span className="flex items-center gap-1.5">
                Original
              </span>
              <span className="text-[12px]">{originalWordCount} words</span>
            </div>
            <div className="flex-1 p-3 overflow-y-auto text-xs sm:text-sm text-foreground dark:text-zinc-200 leading-relaxed whitespace-pre-wrap font-sans">
              {renderTextWithLinks(draftText)}
            </div>
          </div>

          {/* Resizer Divider between Original & Rewritten */}
          <PanelResizer {...resizer} />

          {/* Right Pane: Rewritten Draft */}
          <div 
            style={{ width: isLargeScreen ? `${100 - comparisonSplit}%` : '100%' }}
            className="flex flex-col h-full min-h-0 bg-card overflow-hidden"
          >
            <div className="px-3 py-2 border-b border-border flex items-center justify-between text-xs font-medium text-foreground shrink-0">
              <span className="flex items-center gap-1.5">
                Rewritten
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-muted-foreground font-medium">{rewrittenWordCount} words</span>
                <button
                  onClick={() => {
                    if (!isEditingRewritten) setEditedRewrittenText(rewrittenText);
                    setIsEditingRewritten(!isEditingRewritten);
                  }}
                  className="text-[12px] font-medium underline text-foreground dark:text-zinc-300 hover:text-danger cursor-pointer"
                >
                  {isEditingRewritten ? 'Done' : 'Edit'}
                </button>
              </div>
            </div>

            <div className="flex-1 p-3 overflow-y-auto">
              {isEditingRewritten ? (
                <Textarea
                  value={editedRewrittenText}
                  onChange={(e) => setEditedRewrittenText(e.target.value)}
                  rows={12}
                  className="w-full h-full resize-none rounded-xl border border-border bg-card p-3 text-xs sm:text-sm font-sans leading-relaxed text-foreground dark:text-zinc-100 focus-visible:ring-0 shadow-inner"
                />
              ) : (
                <div className="text-xs sm:text-sm text-foreground dark:text-zinc-100 leading-relaxed whitespace-pre-wrap font-sans">
                  {renderTextWithLinks(rewrittenText)}
                  {isRewriting && (
                    <span className="rounded-lg inline-block w-2 h-4 bg-brand animate-pulse ml-1 align-middle" />
                  )}
                </div>
              )}
            </div>
            <DraftReviewNotice review={review} className="border-x-0 border-b-0" />
            <AiWritingCheck
              text={isEditingRewritten ? editedRewrittenText : rewrittenText}
              disabled={isRewriting}
              model={selectedModel}
              onApply={(revised) => {
                setRewrittenText(revised);
                setEditedRewrittenText(revised);
              }}
              className="shrink-0 border-x-0 border-b-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
