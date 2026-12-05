import { MinimizeButton } from '@/src/components/PanelPair';
import { forwardRef } from 'react';
import { Check, Columns, Copy, LayoutList, Loader2, Mail, ShieldCheck, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';
import { EmptyState } from '@/src/components/EmptyState';
import { Textarea } from '@/src/components/ui/textarea';
import { AiWritingCheck } from '@/src/components/AiWritingCheck';
import { DraftReviewNotice } from '@/src/components/DraftReviewNotice';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import { renderTextWithLinks } from '@/src/components/RichChatInput';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { QUICK_VARIANTS_CONFIG, type DraftReview, type QuickVariantId } from '@/src/lib/gemini';
import { getSavedSettings, internalNoteTemplateOf } from '@/src/lib/customization';
import { INTERNAL_NOTE_MARKER } from '@/shared/noteTemplates';
import { joinInternalNote, splitInternalNote, type VariantTexts } from './types';

export type CopyTarget = 'full' | 'body' | 'note';

interface OutputPanelProps {
  width: string;
  model: string;
  variantTexts: VariantTexts;
  /** Check result for the selected version. */
  review?: DraftReview;
  streamingVariants: Record<QuickVariantId, boolean>;
  selectedVariantId: QuickVariantId;
  onSelectVariant: (id: QuickVariantId) => void;
  onChangeSelectedText: (text: string) => void;
  isGenerating: boolean;
  isCompareMode: boolean;
  onCompareModeChange: (compare: boolean) => void;
  copiedType: CopyTarget | null;
  onCopy: (type: CopyTarget) => void;
  /** Height of the email box above the internal note, as a percent. */
  topHeightPercent: number;
  resizeHandleProps: { onMouseDown: (e: React.MouseEvent) => void; onTouchStart?: (e: React.TouchEvent) => void };
  onTransferToDraftRewriter?: (draftText: string) => void;
  onTransferToFactChecker?: (text: string, autoRun?: boolean) => void;
}

/** Right panel: the three tone versions, as tabs with an editor, or side by side. */
export const OutputPanel = forwardRef<HTMLDivElement, OutputPanelProps>(function OutputPanel(props, ref) {
  const {
    width,
    model,
    variantTexts,
    review,
    streamingVariants,
    selectedVariantId,
    onSelectVariant,
    onChangeSelectedText,
    isGenerating,
    isCompareMode,
    onCompareModeChange,
    copiedType,
    onCopy,
    topHeightPercent,
    resizeHandleProps,
    onTransferToDraftRewriter,
    onTransferToFactChecker,
  } = props;

  const outputEmail = variantTexts[selectedVariantId] || '';
  const { email: emailContent, note: internalNoteContent } = splitInternalNote(outputEmail);
  const hasAnyVariantContent = Object.values(variantTexts).some((t) => t.trim().length > 0);

  let body: React.ReactNode;
  if (isCompareMode && hasAnyVariantContent) {
    body = (
      <CompareView
        variantTexts={variantTexts}
        streamingVariants={streamingVariants}
        selectedVariantId={selectedVariantId}
        onChoose={(id) => {
          onSelectVariant(id);
          onCompareModeChange(false);
        }}
      />
    );
  } else if (outputEmail) {
    body = (
      <div className="flex-1 p-3 flex flex-col min-h-0 overflow-hidden">
        {/* Customer email */}
        <div style={{ height: `${topHeightPercent}%` }} className="flex flex-col gap-2 min-h-[120px] overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <span className="text-sm font-medium">Customer email</span>
            <Button onClick={() => onCopy('body')}>
              {copiedType === 'body' ? <Check /> : <Copy />}
              {copiedType === 'body' ? 'Copied' : 'Copy email'}
            </Button>
          </div>
          <Textarea
            value={emailContent}
            onChange={(e) => onChangeSelectedText(joinInternalNote(e.target.value, internalNoteContent))}
            aria-label="Customer email"
            className="flex-1 min-h-0 resize-none p-3 md:text-sm leading-relaxed"
          />
          <DraftReviewNotice review={review} className="rounded-lg" />
          <AiWritingCheck
            text={emailContent}
            disabled={isGenerating}
            model={model}
            onApply={(revised) => onChangeSelectedText(joinInternalNote(revised, internalNoteContent))}
            className="shrink-0"
          />
        </div>

        <ResizeHandle orientation="row" title="Drag to resize" {...resizeHandleProps} />

        {/* Internal support note (+++INT+++) */}
        <div style={{ height: `${100 - topHeightPercent}%` }} className="flex flex-col gap-2 flex-1 min-h-[100px] overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <span className="text-sm font-medium">
              Internal note <span className="font-normal text-muted-foreground">(not sent to the customer)</span>
            </span>
            {internalNoteContent && (
              <Button variant="outline" onClick={() => onCopy('note')}>
                {copiedType === 'note' ? <Check /> : <Copy />}
                {copiedType === 'note' ? 'Copied' : 'Copy note'}
              </Button>
            )}
          </div>
          <Textarea
            value={internalNoteContent}
            onChange={(e) => onChangeSelectedText(joinInternalNote(emailContent, e.target.value))}
            aria-label="Internal note"
            placeholder={`${INTERNAL_NOTE_MARKER}\n${internalNoteTemplateOf(getSavedSettings())}`}
            className="flex-1 min-h-0 resize-none p-3 font-mono leading-relaxed bg-muted shadow-none"
          />
        </div>

        <div className="pt-3 flex flex-wrap items-center gap-2 shrink-0">
          {onTransferToFactChecker && (
            <Button variant="outline" onClick={() => onTransferToFactChecker(emailContent || outputEmail, true)}>
              <ShieldCheck />
              Fact-check
            </Button>
          )}
          {onTransferToDraftRewriter && (
            <Button variant="outline" onClick={() => onTransferToDraftRewriter(emailContent || outputEmail)}>
              <Wand2 />
              Edit in Rewriter
            </Button>
          )}
          {internalNoteContent && (
            <Button variant="ghost" className="ml-auto" onClick={() => onCopy('full')}>
              {copiedType === 'full' ? <Check /> : <Copy />}
              Copy email and note
            </Button>
          )}
        </div>
      </div>
    );
  } else if (isGenerating) {
    body = <AIAnalyzingIndicator title="Writing your replies" subtitle="Three versions and an internal note. They appear here as they're written." />;
  } else {
    body = (
      <EmptyState
        icon={Mail}
        title="Your replies will appear here"
        description="Add your notes, then generate. You'll get a direct, a balanced, and an empathetic version."
      />
    );
  }

  return (
    <div
      ref={ref}
      style={{ width }}
      className="flex flex-col bg-card border border-border rounded-xl overflow-hidden h-full min-h-[500px] flex-1 min-w-0"
    >
      <div className="px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2 shrink-0">
        <Segmented
          aria-label="Reply version"
          value={selectedVariantId}
          onChange={(id) => {
            onSelectVariant(id);
            onCompareModeChange(false);
          }}
          options={QUICK_VARIANTS_CONFIG.map((v) => ({
            value: v.id,
            title: v.tagline,
            label: (
              <>
                {v.badge}
                {streamingVariants[v.id] && <Loader2 className="size-3 animate-spin" />}
              </>
            ),
          }))}
        />
        <div className="flex items-center gap-1 ml-auto">
          {hasAnyVariantContent && (
            <Button variant="ghost" onClick={() => onCompareModeChange(!isCompareMode)} aria-pressed={isCompareMode}>
              {isCompareMode ? <LayoutList /> : <Columns />}
              {isCompareMode ? 'Back to editor' : 'Compare all'}
            </Button>
          )}
          <MinimizeButton />
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">{body}</div>
    </div>
  );
});

interface CompareViewProps {
  variantTexts: VariantTexts;
  streamingVariants: Record<QuickVariantId, boolean>;
  selectedVariantId: QuickVariantId;
  onChoose: (id: QuickVariantId) => void;
}

function CompareView({ variantTexts, streamingVariants, selectedVariantId, onChoose }: CompareViewProps) {
  return (
    <div className="flex-1 p-3 overflow-y-auto">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 h-full min-h-[480px]">
        {QUICK_VARIANTS_CONFIG.map((v) => {
          const { email, note } = splitInternalNote(variantTexts[v.id] || '');
          return (
            <div
              key={v.id}
              className={`flex flex-col border rounded-lg overflow-hidden ${selectedVariantId === v.id ? 'border-brand' : 'border-border'}`}
            >
              <div className="p-3 border-b border-border shrink-0">
                <p className="text-sm font-medium">{v.badge}</p>
                <p className="text-xs text-muted-foreground">{v.tagline}</p>
              </div>
              <div className="flex-1 p-3 overflow-y-auto text-sm whitespace-pre-wrap leading-relaxed min-h-[160px]">
                {email ? (
                  renderTextWithLinks(email)
                ) : (
                  <span className="text-muted-foreground">{streamingVariants[v.id] ? 'Writing…' : 'Nothing generated yet.'}</span>
                )}
              </div>
              {note && (
                <div className="p-3 bg-muted text-xs border-t border-border max-h-[140px] overflow-y-auto whitespace-pre-wrap">{note}</div>
              )}
              <div className="p-2 border-t border-border flex items-center gap-2 shrink-0">
                <Button className="flex-1" variant="outline" onClick={() => onChoose(v.id)} disabled={!email}>
                  Use this
                </Button>
                <Button
                  variant="ghost"
                  disabled={!email}
                  onClick={() => {
                    navigator.clipboard.writeText(email);
                    toast.success('Email copied');
                  }}
                >
                  <Copy />
                  Copy
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
