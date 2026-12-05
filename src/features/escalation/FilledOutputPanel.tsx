import { MinimizeButton } from '@/src/components/PanelPair';
import { Check, CheckCircle2, Copy, Download, Edit3, ExternalLink, FileText, Link2, RefreshCw } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { EmptyState } from '@/src/components/EmptyState';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import { renderTextWithLinks } from '@/src/components/RichChatInput';
import { DraftReviewNotice } from '@/src/components/DraftReviewNotice';
import type { DraftReview } from '@/src/lib/gemini';
import { templateCompleteness } from './data';

interface FilledOutputPanelProps {
  filledText: string;
  setFilledText: (text: string) => void;
  /** Name of the template the output was filled from. */
  filledWith: string;
  templateName: string;
  timezone: string;
  detectedLinks: string[];
  /** What the check against the notes corrected, and what it found missing. */
  review: DraftReview | null;
  isGenerating: boolean;
  canRefill: boolean;
  isEditMode: boolean;
  setIsEditMode: (edit: boolean) => void;
  isCopied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onRefill: () => void;
  onTransferToQuickReply?: (emailText: string, replyText: string) => void;
  onTransferToDraftRewriter?: (draftText: string) => void;
}

/** Right panel: the filled template, read-only with links or editable, plus copy / download / transfer. */
export function FilledOutputPanel({
  filledText,
  setFilledText,
  filledWith,
  templateName,
  timezone: ESCALATION_TIMEZONE,
  detectedLinks,
  review,
  isGenerating,
  canRefill,
  isEditMode,
  setIsEditMode,
  isCopied,
  onCopy: handleCopy,
  onDownload: handleDownload,
  onRefill: handleFill,
  onTransferToQuickReply,
  onTransferToDraftRewriter,
}: FilledOutputPanelProps) {
  const completeness = templateCompleteness(filledText);
  const selectedTemplate = { name: templateName };

  return (
    <div className="rounded-xl overflow-hidden flex-1 flex flex-col min-h-[420px] lg:min-h-0 shrink-0 lg:shrink bg-card border border-border shadow-sm dark:shadow-none">
    <div className="shrink-0 min-h-11 px-3 py-1.5 border-b border-border flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm font-medium truncate">
          {filledWith ? filledWith : 'Result'}
        </span>
        {completeness && (
          <span className="rounded-md hidden sm:inline-flex items-center gap-1 text-[12px] font-medium px-1.5 bg-white dark:bg-zinc-700 text-foreground border border-border shrink-0">
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
            {completeness.filled} filled, {completeness.blank} blank
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {filledText && (
          <>
          <Button variant="ghost" onClick={() => setIsEditMode(!isEditMode)} aria-pressed={isEditMode}>
            {isEditMode ? <Check /> : <Edit3 />}
            {isEditMode ? 'Done' : 'Edit'}
          </Button>
          <Button variant="ghost" size="icon" onClick={handleDownload} title="Download as text file" aria-label="Download as text file">
            <Download />
          </Button>
          <Button onClick={handleCopy}>
            {isCopied ? <Check /> : <Copy />}
            {isCopied ? 'Copied' : 'Copy'}
          </Button>
          </>
        )}
        <MinimizeButton />
      </div>
    </div>

    <div className="flex-1 min-h-0 relative flex flex-col">
      {isGenerating ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <AIAnalyzingIndicator title={`Filling "${selectedTemplate.name}"`} subtitle="Anything your notes don't cover is left blank." />
        </div>
      ) : !filledText.trim() ? (
        <EmptyState icon={FileText} title="Your filled template will appear here" description="Choose a template, paste your notes, then fill it." />
      ) : isEditMode ? (
        <div className="flex-1 p-2 sm:p-3 flex flex-col min-h-0">
          <textarea
            value={filledText}
            onChange={(e) => setFilledText(e.target.value)}
            aria-label="Filled template text"
            className="flex-1 w-full p-3 font-mono text-xs leading-relaxed bg-muted dark:bg-zinc-950 text-foreground dark:text-zinc-100 border border-border rounded-xl resize-none focus:outline-none focus:ring-3 focus:ring-ring/20 focus:border-ring"
          />
        </div>
      ) : (
        <div className="flex-1 p-3 sm:p-4 overflow-y-auto">
          <div className="rounded-xl bg-muted dark:bg-zinc-950 border border-border p-3 sm:p-4 font-mono text-xs text-foreground dark:text-zinc-100 whitespace-pre-wrap break-words leading-relaxed select-text shadow-sm">
            {renderTextWithLinks(filledText)}
          </div>

          <DraftReviewNotice review={review} className="rounded-lg mt-3" />

          {detectedLinks.length > 0 && (
            <div className="rounded-xl mt-3 p-2.5 bg-card border border-border space-y-1.5">
              <span className="text-[12px] font-semibold text-foreground flex items-center gap-1">
                <Link2 className="w-3 h-3 text-brand" /> Links from your notes ({detectedLinks.length})
              </span>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {detectedLinks.map((link) => (
                  <div key={link} className="rounded-lg flex items-center justify-between gap-2 text-xs p-1 bg-muted dark:bg-zinc-800 border border-border">
                    <span className="truncate font-mono text-zinc-700 dark:text-zinc-300">{link}</span>
                    <a href={link} target="_blank" rel="noopener noreferrer" className="shrink-0 p-1 text-brand " title="Open link in new tab">
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>

    {filledText && (
      <div className="shrink-0 px-3 py-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={handleFill} disabled={!canRefill}>
          <RefreshCw className={isGenerating ? 'animate-spin' : ''} />
          Fill again
        </Button>
        <div className="flex items-center gap-2">
          {onTransferToDraftRewriter && (
            <Button variant="outline" onClick={() => onTransferToDraftRewriter(filledText)}>
              Edit in Rewriter
            </Button>
          )}
          {onTransferToQuickReply && (
            <Button variant="outline" onClick={() => onTransferToQuickReply('', filledText)}>
              Use in Quick Reply
            </Button>
          )}
        </div>
      </div>
    )}
    </div>
  );
}
