import { MinimizeButton } from '@/src/components/PanelPair';
import { forwardRef, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { LanguageSelect } from '@/src/components/LanguageSelect';
import { ToneStanceControl } from '@/src/components/ToneStanceControl';
import { RichChatInput } from '@/src/components/RichChatInput';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { getClarityLevel, getToneLevel } from '@/shared/toneStages';
import type { LanguageType } from '@/src/types';

interface InputPanelProps {
  width: string;
  previousEmail: string;
  onPreviousEmailChange: (value: string) => void;
  isPreviousEmailExpanded: boolean;
  onPreviousEmailExpandedChange: (expanded: boolean) => void;
  quickNotes: string;
  onQuickNotesChange: (value: string) => void;
  directness: number;
  onDirectnessChange: (value: number) => void;
  empathy: number;
  onEmpathyChange: (value: number) => void;
  language: LanguageType;
  onLanguageChange: (value: LanguageType) => void;
  isGenerating: boolean;
  onGenerate: () => void;
  /** Height of the previous-email box, as a percent of the panel. */
  topHeightPercent: number;
  resizeHandleProps: { onMouseDown: (e: React.MouseEvent) => void; onTouchStart?: (e: React.TouchEvent) => void };
}

/** Left panel: optional previous email, reply notes, tone controls, language and Generate. */
export const InputPanel = forwardRef<HTMLDivElement, InputPanelProps>(function InputPanel(props, ref) {
  const {
    width,
    previousEmail,
    onPreviousEmailChange,
    isPreviousEmailExpanded,
    onPreviousEmailExpandedChange,
    quickNotes,
    onQuickNotesChange,
    directness,
    onDirectnessChange,
    empathy,
    onEmpathyChange,
    language,
    onLanguageChange,
    isGenerating,
    onGenerate,
    topHeightPercent,
    resizeHandleProps,
  } = props;
  const [isStanceExpanded, setIsStanceExpanded] = useState(false);

  // Ctrl/Cmd + Enter generates
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isGenerating) onGenerate();
    }
  };

  return (
    <div ref={ref} style={{ width }} className="flex flex-col h-full min-h-0 shrink-0">
      {/* Customer's email (collapsible) */}
      {!isPreviousEmailExpanded ? (
        <button
          type="button"
          onClick={() => onPreviousEmailExpandedChange(true)}
          className="mb-3 w-full h-11 px-3 shrink-0 flex items-center gap-2 text-left bg-card border border-border rounded-xl hover:bg-accent transition-colors cursor-pointer"
        >
          {previousEmail ? <ChevronDown className="size-4 text-muted-foreground" /> : <Plus className="size-4 text-muted-foreground" />}
          <span className="text-sm font-medium">{previousEmail ? "Customer's email" : "Add the customer's email"}</span>
          <span className="ml-auto text-xs text-muted-foreground">{previousEmail ? 'Added' : 'Optional'}</span>
        </button>
      ) : (
        <div
          style={{ height: `${topHeightPercent}%` }}
          className="flex flex-col bg-card border border-border rounded-xl p-3 gap-2 min-h-[140px] overflow-hidden shrink-0"
        >
          <div className="flex items-center justify-between shrink-0">
            <span className="text-sm font-medium">
              Customer's email <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <div className="flex items-center">
              {previousEmail && (
                <Button variant="ghost" size="icon-sm" onClick={() => onPreviousEmailChange('')} title="Clear" aria-label="Clear customer's email">
                  <Trash2 />
                </Button>
              )}
              <Button variant="ghost" size="icon-sm" onClick={() => onPreviousEmailExpandedChange(false)} title="Collapse" aria-label="Collapse customer's email">
                <ChevronUp />
              </Button>
            </div>
          </div>
          <RichChatInput
            value={previousEmail}
            onChange={onPreviousEmailChange}
            onKeyDown={handleKeyDown}
            placeholder="Paste the email or thread you're replying to"
            fontFamily="sans"
            border={true}
            className="flex-1 min-h-0"
            maxHeight="none"
          />
        </div>
      )}

      {isPreviousEmailExpanded && <ResizeHandle orientation="row" title="Drag to resize" {...resizeHandleProps} />}

      {/* Reply notes, tone, language and Generate */}
      <div
        data-tour="reply-notes"
        style={{ height: isPreviousEmailExpanded ? `${100 - topHeightPercent}%` : '100%' }}
        className="flex flex-col bg-card border border-border rounded-xl p-3 gap-2 flex-1 min-h-[260px] overflow-y-auto"
      >
        <div className="flex items-center justify-between shrink-0 h-7">
          <span className="text-sm font-medium">Your notes</span>
          <div className="flex items-center">
            {quickNotes && (
              <Button variant="ghost" size="icon-sm" onClick={() => onQuickNotesChange('')} title="Clear" aria-label="Clear notes">
                <Trash2 />
              </Button>
            )}
            <MinimizeButton />
          </div>
        </div>

        <RichChatInput
          value={quickNotes}
          onChange={onQuickNotesChange}
          onKeyDown={handleKeyDown}
          placeholder="What do you want to say? Rough points, findings, and links are fine."
          fontFamily="sans"
          border={true}
          className="flex-1 min-h-[120px]"
          maxHeight="none"
        />

        <div className="shrink-0">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsStanceExpanded(!isStanceExpanded)}
              aria-expanded={isStanceExpanded}
              className="h-8 flex items-center gap-1.5 text-xs cursor-pointer min-w-0"
            >
              <span className="font-medium">Tone</span>
              <span className="text-muted-foreground truncate">
                {getClarityLevel(directness).shortLabel}, {getToneLevel(empathy).shortLabel.toLowerCase()}
              </span>
              {isStanceExpanded ? <ChevronUp className="size-3.5 shrink-0" /> : <ChevronDown className="size-3.5 shrink-0" />}
            </button>
            {(directness !== 50 || empathy !== 50) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onDirectnessChange(50);
                  onEmpathyChange(50);
                }}
              >
                <RotateCcw />
                Reset
              </Button>
            )}
          </div>
          {isStanceExpanded && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pt-1 pb-2">
              <p className="col-span-full text-xs text-muted-foreground">These settings apply to all three lengths.</p>
              <ToneStanceControl title="Directness" value={directness} onChange={onDirectnessChange} />
              <ToneStanceControl title="Empathy" value={empathy} onChange={onEmpathyChange} type="sympathy" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border shrink-0">
          <LanguageSelect value={language} onChange={onLanguageChange} />
          <Button
            size="lg"
            onClick={onGenerate}
            disabled={isGenerating || !quickNotes.trim()}
            title="Generate (Ctrl+Enter or ⌘+Enter)"
          >
            {isGenerating && <Loader2 className="animate-spin" />}
            {isGenerating ? 'Writing replies…' : 'Generate replies'}
          </Button>
        </div>
      </div>
    </div>
  );
});
