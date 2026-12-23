import { forwardRef } from 'react';
import { AlertCircle, Check, Columns, Copy, LayoutList, Loader2, Mail, RefreshCw, ShieldCheck, Wand2 } from 'lucide-react';
import { formatReplyLengthMetric, QUICK_VARIANTS_CONFIG, type QuickVariantId } from '@/shared/quickReplyVariants';
import { INTERNAL_NOTE_MARKER } from '@/shared/noteTemplates';
import { MinimizeButton } from '@/src/components/PanelPair';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';
import { EmptyState } from '@/src/components/EmptyState';
import { Textarea } from '@/src/components/ui/textarea';
import { AiWritingCheck } from '@/src/components/AiWritingCheck';
import { DraftReviewNotice } from '@/src/components/DraftReviewNotice';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import { renderTextWithLinks } from '@/src/components/RichChatInput';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import { joinInternalNote, splitInternalNote, type Replies, type Reply } from './types';

export type CopyTarget = 'full' | 'body' | 'note';

interface VariantControls {
  replies: Replies;
  selectedVariantId: QuickVariantId;
  onRegenerate: (id: QuickVariantId) => void;
  canRegenerate: boolean;
}

interface OutputPanelProps extends VariantControls {
  width: string;
  model: string;
  internalNoteTemplate: string;
  onSelectVariant: (id: QuickVariantId) => void;
  onChangeSelectedText: (text: string) => void;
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

function ReplyStatus({ reply, email, onGenerate, enabled }: {
  reply: Reply;
  email: string;
  onGenerate: () => void;
  enabled: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground shrink-0">
      {email.trim() && <span className="tabular-nums">{formatReplyLengthMetric(email)}</span>}
      {reply.status === 'running' ? (
        <span role="status">Writing…</span>
      ) : (
        <>
          {reply.durationMs != null && <span>{(reply.durationMs / 1000).toFixed(1)}s</span>}
          {enabled && (
            <Button size="xs" variant="ghost" className="ml-auto" onClick={onGenerate}>
              <RefreshCw />
              {reply.error ? 'Retry' : reply.status === 'idle' ? 'Generate' : 'Regenerate'}
            </Button>
          )}
        </>
      )}
      {reply.error && (
        <p role="alert" className="w-full text-danger">
          {reply.error}{reply.text && ' Your previous draft was kept.'}
        </p>
      )}
    </div>
  );
}

/** Select an individual length as soon as it is usable, or compare all three. */
export const OutputPanel = forwardRef<HTMLDivElement, OutputPanelProps>(function OutputPanel(props, ref) {
  const {
    width, model, internalNoteTemplate, replies, selectedVariantId, onSelectVariant, onChangeSelectedText,
    onRegenerate, canRegenerate, isCompareMode, onCompareModeChange, copiedType, onCopy, topHeightPercent,
    resizeHandleProps, onTransferToDraftRewriter, onTransferToFactChecker,
  } = props;
  const selected = replies[selectedVariantId];
  const running = selected.status === 'running';
  const started = Object.values(replies).some((reply) => reply.status !== 'idle');
  const { email, note } = splitInternalNote(selected.text);
  const choose = (id: QuickVariantId) => {
    onSelectVariant(id);
    onCompareModeChange(false);
  };

  let body: React.ReactNode;
  if (isCompareMode && started) {
    body = (
      <CompareView
        replies={replies}
        selectedVariantId={selectedVariantId}
        onChoose={choose}
        canRegenerate={canRegenerate}
        onRegenerate={onRegenerate}
      />
    );
  } else if (selected.text || selected.status === 'done') {
    body = (
      <div className="flex-1 p-3 flex flex-col min-h-0 overflow-y-auto">
        <div style={{ height: `${topHeightPercent}%` }} className="flex flex-col gap-2 min-h-[150px] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between shrink-0 gap-1">
            <span className="text-sm font-medium">Customer email</span>
            <Button onClick={() => onCopy('body')} disabled={running || !email.trim()}>
              {copiedType === 'body' ? <Check /> : <Copy />}
              {copiedType === 'body' ? 'Copied' : 'Copy email'}
            </Button>
          </div>
          <Textarea
            value={email}
            readOnly={running}
            onChange={(e) => onChangeSelectedText(joinInternalNote(e.target.value, note))}
            aria-label="Customer email"
            className="flex-1 min-h-20 resize-none p-3 md:text-sm leading-relaxed"
          />
          <DraftReviewNotice review={selected.review} className="rounded-lg" />
          <AiWritingCheck
            key={selectedVariantId}
            text={email}
            disabled={running}
            model={model}
            onApply={(revised) => onChangeSelectedText(joinInternalNote(revised, note))}
            className="shrink-0"
          />
        </div>

        <ResizeHandle orientation="row" title="Drag to resize" {...resizeHandleProps} />

        <div style={{ height: `${100 - topHeightPercent}%` }} className="flex flex-col gap-2 flex-1 min-h-[120px] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between shrink-0 gap-1">
            <span className="text-sm font-medium">
              Internal note <span className="font-normal text-muted-foreground">(not sent to the customer)</span>
            </span>
            {note && (
              <Button variant="outline" disabled={running} onClick={() => onCopy('note')}>
                {copiedType === 'note' ? <Check /> : <Copy />}
                {copiedType === 'note' ? 'Copied' : 'Copy note'}
              </Button>
            )}
          </div>
          <Textarea
            value={note.slice(INTERNAL_NOTE_MARKER.length).replace(/^\r?\n/, '')}
            readOnly={running}
            onChange={(e) => onChangeSelectedText(joinInternalNote(email, e.target.value))}
            aria-label="Internal note"
            placeholder={internalNoteTemplate}
            className="flex-1 min-h-16 resize-none p-3 font-mono leading-relaxed bg-muted shadow-none"
          />
        </div>

        <div className="pt-3 flex flex-wrap items-center gap-2 shrink-0">
          {onTransferToFactChecker && (
            <Button variant="outline" disabled={running || !email.trim()} onClick={() => onTransferToFactChecker(email.trim(), true)}>
              <ShieldCheck />
              Fact-check
            </Button>
          )}
          {onTransferToDraftRewriter && (
            <Button variant="outline" disabled={running || !email.trim()} onClick={() => onTransferToDraftRewriter(email.trim())}>
              <Wand2 />
              Edit in Rewriter
            </Button>
          )}
          {note && (
            <Button variant="ghost" className="ml-auto" disabled={running} onClick={() => onCopy('full')}>
              {copiedType === 'full' ? <Check /> : <Copy />}
              Copy email and note
            </Button>
          )}
        </div>
      </div>
    );
  } else if (running) {
    body = <AIAnalyzingIndicator title="Writing your reply" subtitle="The email and internal note will appear as they're written." />;
  } else if (started) {
    body = <EmptyState icon={Mail} title="No reply for this length" description="Try this length again or choose another version." />;
  } else {
    body = <EmptyState icon={Mail} title="Your replies will appear here" description="Add your notes to compare concise, default and extended replies." />;
  }

  return (
    <div
      ref={ref}
      style={{ width }}
      className="flex flex-col bg-card border border-border rounded-xl overflow-hidden h-full min-h-[500px] flex-1 min-w-0"
    >
      <div className="px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2 shrink-0">
        <Segmented
          aria-label="Reply length"
          value={selectedVariantId}
          onChange={choose}
          options={QUICK_VARIANTS_CONFIG.map((v) => ({
            value: v.id,
            title: v.tagline,
            label: (
              <>
                {v.badge}
                {replies[v.id].status === 'running' && <Loader2 className="size-3 animate-spin" aria-label="Writing" />}
                {replies[v.id].error && <AlertCircle className="size-3 text-danger" aria-label="Failed" />}
              </>
            ),
          }))}
        />
        <div className="flex items-center gap-1 ml-auto">
          {started && (
            <Button variant="ghost" onClick={() => onCompareModeChange(!isCompareMode)} aria-pressed={isCompareMode}>
              {isCompareMode ? <LayoutList /> : <Columns />}
              {isCompareMode ? 'Back to editor' : 'Compare all'}
            </Button>
          )}
          <MinimizeButton />
        </div>
        {started && !canRegenerate && <p className="w-full text-xs text-muted-foreground">Inputs changed. Generate all replies to use the new settings and notes.</p>}
        {started && !isCompareMode && (
          <div className="w-full">
            <ReplyStatus reply={selected} email={email} onGenerate={() => onRegenerate(selectedVariantId)} enabled={canRegenerate} />
          </div>
        )}
      </div>
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">{body}</div>
    </div>
  );
});

function CompareView({ replies, selectedVariantId, onChoose, canRegenerate, onRegenerate }: VariantControls & {
  onChoose: (id: QuickVariantId) => void;
}) {
  const { copy } = useCopyFeedback();
  return (
    <div className="flex-1 p-3 overflow-y-auto">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] auto-rows-[minmax(22rem,1fr)] gap-3 h-full">
        {QUICK_VARIANTS_CONFIG.map((v) => {
          const reply = replies[v.id];
          const { email, note } = splitInternalNote(reply.text);
          const running = reply.status === 'running';
          return (
            <div
              key={v.id}
              className={`flex flex-col border rounded-lg overflow-y-auto ${selectedVariantId === v.id ? 'border-brand' : 'border-border'}`}
            >
              <div className="p-3 border-b border-border space-y-1 shrink-0">
                <p className="text-sm font-medium">{v.badge}</p>
                <p className="text-xs text-muted-foreground">{v.tagline}</p>
                <ReplyStatus reply={reply} email={email} onGenerate={() => onRegenerate(v.id)} enabled={canRegenerate} />
              </div>
              <div className="flex-1 p-3 overflow-y-auto text-sm whitespace-pre-wrap leading-relaxed min-h-20 break-words">
                {email ? renderTextWithLinks(email) : !running && <span className="text-muted-foreground">No reply yet.</span>}
              </div>
              {note && (
                <div className="p-3 bg-muted text-xs border-t border-border max-h-28 overflow-y-auto whitespace-pre-wrap">{note}</div>
              )}
              <DraftReviewNotice review={reply.review} />
              <div className="p-2 border-t border-border flex flex-wrap items-center gap-2 shrink-0">
                <Button className="flex-1" variant="outline" onClick={() => onChoose(v.id)} disabled={!email || running}>
                  Use this
                </Button>
                <Button variant="ghost" disabled={!email.trim() || running} onClick={() => copy(email.trim(), 'Email copied')}>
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
