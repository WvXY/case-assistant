import type { CitationOutputFormat } from './types';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Segmented, type SegmentedOption } from '@/src/components/ui/segmented';
import { renderTextWithLinks } from '@/src/components/RichChatInput';

interface CitedEmailViewProps {
  handleApplyAllFixesAndCitations: () => void;
  handleCopyText: (text: string, id: string, label: string) => void;
  formattedOutputText: string;
  copiedId: string | null;
  setCitationFormat: (format: CitationOutputFormat) => void;
  citationFormat: CitationOutputFormat;
  onTransferToQuickReply: ((emailText: string, replyText: string) => void) | undefined;
  onTransferToDraftRewriter: ((draftText: string) => void) | undefined;
}

const FORMATS: SegmentedOption<CitationOutputFormat>[] = [
  { value: 'FOOTNOTES', label: 'Footnotes', title: 'Numbered references with links at the end' },
  { value: 'INLINE_URLS', label: 'Inline links', title: 'Links next to each claim' },
  { value: 'CLEAN_VERIFIED', label: 'No links', title: 'Corrected text only' },
  { value: 'PROOF_SHEET', label: 'Internal notes', title: 'Evidence for each sentence, for your case notes' },
];

/** The corrected email with its sources, in the chosen citation format. */
export function CitedEmailView({
  handleApplyAllFixesAndCitations,
  handleCopyText,
  formattedOutputText,
  copiedId,
  setCitationFormat,
  citationFormat,
  onTransferToQuickReply,
  onTransferToDraftRewriter,
}: CitedEmailViewProps) {
  const isCopied = copiedId === 'cited-email';

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented aria-label="Citation format" options={FORMATS} value={citationFormat} onChange={setCitationFormat} />
        <Button onClick={() => handleCopyText(formattedOutputText, 'cited-email', 'Text')}>
          {isCopied ? <Check /> : <Copy />}
          {isCopied ? 'Copied' : 'Copy'}
        </Button>
      </div>

      <div className="rounded-lg flex-1 p-3 bg-background border border-border text-sm text-foreground whitespace-pre-wrap leading-relaxed overflow-y-auto">
        {renderTextWithLinks(formattedOutputText)}
      </div>

      <div className="shrink-0 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={handleApplyAllFixesAndCitations}>
          Replace my draft
        </Button>
        {onTransferToQuickReply && (
          <Button variant="outline" onClick={() => onTransferToQuickReply('', formattedOutputText)}>
            Use in Quick Reply
          </Button>
        )}
        {onTransferToDraftRewriter && (
          <Button variant="outline" onClick={() => onTransferToDraftRewriter(formattedOutputText)}>
            Edit in Rewriter
          </Button>
        )}
      </div>
    </div>
  );
}
