import { MinimizeButton } from '@/src/components/PanelPair';
import { Check, CheckCircle2, Copy, FileCheck, ShieldCheck, Wand2 } from 'lucide-react';
import { EmptyState } from '@/src/components/EmptyState';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';
import { Badge } from '@/src/components/ui/badge';
import { Textarea } from '@/src/components/ui/textarea';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import { AiWritingCheck } from '@/src/components/AiWritingCheck';
import { DraftReviewNotice } from '@/src/components/DraftReviewNotice';
import type { ClosingCaseResult, ClosingLanguageCode } from '@/src/lib/gemini';
import { LANGUAGE_META } from './data';

export type ClosingOutputTab = 'customerEmail' | 'internalNote' | 'breakdown';

interface ClosingOutputPanelProps {
  result: ClosingCaseResult | null;
  isGenerating: boolean;
  selectedModel: string;
  activeOutputTab: ClosingOutputTab;
  setActiveOutputTab: (tab: ClosingOutputTab) => void;
  activeEmailLang: ClosingLanguageCode;
  /** Language tabs, case language first. */
  orderedLanguageTabs: ClosingLanguageCode[];
  onSelectEmailLanguage: (lang: ClosingLanguageCode) => void;
  emails: Partial<Record<ClosingLanguageCode, string>>;
  preview: string;
  editableEmail: string;
  setEditableEmail: (value: string) => void;
  editableInternalNote: string;
  setEditableInternalNote: (value: string) => void;
  copiedEmail: boolean;
  copiedInternal: boolean;
  onCopyEmail: () => void;
  onCopyInternalNote: () => void;
  onTransferToDraftRewriter?: (draftText: string) => void;
  onTransferToFactChecker?: (text: string, autoRun?: boolean) => void;
}

/** Right panel: customer email (per language), internal note, and story breakdown tabs. */
export function ClosingOutputPanel({
  result,
  isGenerating,
  selectedModel,
  activeOutputTab,
  setActiveOutputTab,
  activeEmailLang,
  orderedLanguageTabs,
  onSelectEmailLanguage,
  emails,
  preview,
  editableEmail,
  setEditableEmail,
  editableInternalNote,
  setEditableInternalNote,
  copiedEmail,
  copiedInternal,
  onCopyEmail: handleCopyCustomerEmail,
  onCopyInternalNote: handleCopyInternalNote,
  onTransferToDraftRewriter,
  onTransferToFactChecker,
}: ClosingOutputPanelProps) {
  return (
    <div className="flex-1 flex flex-col bg-card border border-border rounded-xl overflow-hidden min-w-0 min-h-[420px] md:min-h-0">
      <div className="px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2 shrink-0">
        <Segmented
          aria-label="Result"
          value={activeOutputTab}
          onChange={setActiveOutputTab}
          options={[
            { value: 'customerEmail', label: 'Customer email' },
            { value: 'internalNote', label: 'Internal note' },
            { value: 'breakdown', label: 'Summary' },
          ]}
        />

        <div className="flex items-center gap-2 ml-auto">
          {activeOutputTab === 'customerEmail' && (
            <div className="flex items-center gap-2">
              {result && (
                <select
                  disabled={isGenerating}
                  title="Generate another language or return to an edited version"
                  value={activeEmailLang}
                  onChange={(e) => onSelectEmailLanguage(e.target.value as ClosingLanguageCode)}
                  aria-label="Email language"
                  className="h-8 px-2 rounded-lg border border-border bg-card text-xs cursor-pointer"
                >
                  {orderedLanguageTabs.map((code, index) => (
                    <option key={code} value={code}>
                      {LANGUAGE_META[code].label}
                      {index === 0 ? ' (customer)' : emails[code] === undefined ? ' — Generate' : ''}
                    </option>
                  ))}
                </select>
              )}
              <Button onClick={handleCopyCustomerEmail} disabled={isGenerating || !editableEmail}>
                {copiedEmail ? <Check /> : <Copy />}
                {copiedEmail ? 'Copied' : 'Copy email'}
              </Button>
            </div>
          )}
          {activeOutputTab === 'internalNote' && (
            <Button onClick={handleCopyInternalNote} disabled={isGenerating || !editableInternalNote}>
              {copiedInternal ? <Check /> : <Copy />}
              {copiedInternal ? 'Copied' : 'Copy note'}
            </Button>
          )}
          <MinimizeButton />
        </div>
      </div>

      {/* Right Panel Content Body */}
      <div className="rounded-lg flex-1 min-h-0 p-3 bg-card overflow-y-auto">

        {isGenerating ? (
          preview ? <p className="whitespace-pre-wrap text-sm break-words">{preview}</p> :
          <AIAnalyzingIndicator title="Writing the closing email" subtitle="Reading the case history and matching the customer's language." />
        ) : activeOutputTab === 'customerEmail' ? (
          <div className="flex flex-col h-full space-y-2 animate-fade-scale">
            {result ? (
              <>
                <Textarea
                  value={editableEmail}
                  onChange={(e) => setEditableEmail(e.target.value)}
                  placeholder="Customer closing email..."
                  className="flex-1 w-full h-full resize-none rounded-xl border border-border bg-card p-3 text-xs sm:text-sm font-sans leading-relaxed text-foreground dark:text-zinc-100 focus-visible:ring-0 shadow-inner"
                />

                <DraftReviewNotice review={result.reviews?.[activeEmailLang]} className="rounded-lg" />

                <AiWritingCheck
                  key={activeEmailLang}
                  text={editableEmail}
                  disabled={isGenerating}
                  model={selectedModel}
                  onApply={setEditableEmail}
                  className="shrink-0"
                />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onTransferToFactChecker && (
                    <Button variant="outline" onClick={() => onTransferToFactChecker(editableEmail, true)}>
                      <ShieldCheck />
                      Fact-check
                    </Button>
                  )}
                  {onTransferToDraftRewriter && (
                    <Button variant="outline" onClick={() => onTransferToDraftRewriter(editableEmail)}>
                      <Wand2 />
                      Edit in Rewriter
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <EmptyState icon={FileCheck} title="Your closing email will appear here" description="Paste the case history, then generate. The email matches the customer's language." />
            )}
          </div>
        ) : activeOutputTab === 'internalNote' ? (
          <div className="flex flex-col h-full space-y-2 animate-fade-scale">
            {result ? (
              <>
                <Textarea
                  value={editableInternalNote}
                  onChange={(e) => setEditableInternalNote(e.target.value)}
                  className="flex-1 w-full h-full resize-none rounded-xl border border-border bg-muted dark:bg-zinc-950 p-3.5 text-xs font-mono leading-relaxed text-foreground dark:text-zinc-100 focus-visible:ring-0"
                />
              </>
            ) : (
              <EmptyState icon={ShieldCheck} title="No internal note yet" description="An English summary for your case tracker is written along with the email." />
            )}
          </div>
        ) : (
          <div className="h-full overflow-y-auto space-y-3 pr-1 animate-fade-scale">
            {result ? (
              <>
                <div className="p-3 bg-muted dark:bg-zinc-800 border border-border rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Case details
                    </span>
                    <Badge variant="outline" className="border-border text-[12px]">
                      {result.closingType}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="rounded-xl p-2 bg-card border border-border space-y-0.5">
                      <span className="text-[12px] font-medium text-muted-foreground">Customer language</span>
                      <p className="font-medium text-foreground">
                        {LANGUAGE_META[result.detectedLanguage]?.label || result.detectedLanguage}
                      </p>
                    </div>
                    <div className="rounded-xl p-2 bg-card border border-border space-y-0.5">
                      <span className="text-[12px] font-medium text-muted-foreground">Service</span>
                      <p className="font-medium text-foreground">{result.impactedService || 'Not stated'}</p>
                    </div>
                    <div className="rounded-xl p-2 bg-card border border-border space-y-0.5">
                      <span className="text-[12px] font-medium text-muted-foreground">Status</span>
                      <p className="font-medium text-emerald-600 dark:text-emerald-400">{result.issueSolved || 'Unknown'}</p>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-card border border-border rounded-xl space-y-1">
                  <span className="text-[12px] font-medium text-muted-foreground">Summary</span>
                  <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed font-sans">{result.ticketSummary}</p>
                </div>

                <div className="p-3 bg-card border border-border rounded-xl space-y-1">
                  <span className="text-[12px] font-medium text-muted-foreground">Work done</span>
                  <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed font-sans">{result.workPerformed}</p>
                </div>

                {result.documentation && (
                  <div className="p-3 bg-muted border border-border rounded-xl space-y-1">
                    <span className="text-[12px] font-medium text-amber-800 dark:text-amber-400">Documentation</span>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed font-mono">{result.documentation}</p>
                  </div>
                )}
              </>
            ) : (
              <EmptyState icon={CheckCircle2} title="No summary yet" description="Generate a closing to see the key case details." />
            )}
          </div>
        )}

      </div>
    </div>
  );
}
