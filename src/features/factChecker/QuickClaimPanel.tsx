import type { ClaimLookupResult, FactCheckDocCitation } from '@/src/lib/gemini';
import type { ActiveToolMode } from './types';
import { Bookmark, Copy, ExternalLink, Loader2, PlusCircle, Search, X } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { StatusBadge } from './StatusBadge';

interface QuickClaimPanelProps {
  setActiveToolMode: (mode: ActiveToolMode) => void;
  quickClaimQuery: string;
  setQuickClaimQuery: (text: string) => void;
  isSearchingClaim: boolean;
  handleRunClaimLookup: (query?: string) => void;
  claimResult: ClaimLookupResult | null;
  handleCopyText: (text: string, id: string, label: string) => void;
  handleInsertDocCitationIntoDraft: (doc: { title: string; url: string; snippet?: string }, sentenceToAppend?: string) => void;
  handleToggleSaveDoc: (doc: FactCheckDocCitation) => void;
}

export function QuickClaimPanel({
  setActiveToolMode,
  quickClaimQuery,
  setQuickClaimQuery,
  isSearchingClaim,
  handleRunClaimLookup,
  claimResult,
  handleCopyText,
  handleInsertDocCitationIntoDraft,
  handleToggleSaveDoc,
}: QuickClaimPanelProps) {

  return (
    <div className="shrink-0 mb-3 p-3 bg-card border border-border rounded-xl space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Look up a claim</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setActiveToolMode('AUDITOR')} title="Close" aria-label="Close">
            <X />
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={quickClaimQuery}
          onChange={(e) => setQuickClaimQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !isSearchingClaim) {
              handleRunClaimLookup();
            }
          }}
          placeholder="A technical claim or question, such as: what does HTTP 503 mean?" aria-label="Claim or question"
          className="rounded-lg flex-1 h-9 px-3 text-xs bg-white dark:bg-zinc-950 text-foreground border border-border focus:outline-none"
        />
        <Button size="lg" onClick={() => handleRunClaimLookup()} disabled={isSearchingClaim || !quickClaimQuery.trim()}>
          {isSearchingClaim ? <Loader2 className="animate-spin" /> : <Search />}
          {isSearchingClaim ? 'Searching…' : 'Find source'}
        </Button>
      </div>

      {claimResult && (
        <div className="rounded-xl p-3 bg-white dark:bg-zinc-950 border border-border space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {<StatusBadge status={claimResult.status} isMeaningful={true} />}
              <span className="text-xs font-medium text-muted-foreground">
                {claimResult.explanation}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const firstDoc = claimResult.officialDocs[0];
                  const block = firstDoc
                    ? `${claimResult.docBackedSentence} [1]\n\n[1] ${firstDoc.title}\n${firstDoc.url}`
                    : claimResult.docBackedSentence;
                  handleCopyText(block, 'quick-claim-copy', 'Doc-backed sentence + citation');
                }}
                className="rounded-lg h-7 px-2.5 text-[12px] font-semibold bg-primary text-primary-foreground border border-border flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-2.5 h-2.5" />
                <span>Copy with citation</span>
              </button>
              {claimResult.officialDocs[0] && (
                <button
                  type="button"
                  onClick={() =>
                    handleInsertDocCitationIntoDraft(claimResult.officialDocs[0], claimResult.docBackedSentence)
                  }
                  className="rounded-lg h-7 px-2.5 text-[12px] font-semibold bg-highlight text-foreground border border-border flex items-center gap-1 cursor-pointer"
                >
                  <PlusCircle className="w-2.5 h-2.5" />
                  <span>Add to draft</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-lg p-2 bg-success-soft/60 dark:bg-emerald-950/30 border border-border text-xs font-semibold text-foreground">
            “{claimResult.docBackedSentence}”
          </div>

          {claimResult.officialDocs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
              {claimResult.officialDocs.map((doc, idx) => (
                <div
                  key={idx}
                  className="rounded-lg p-2 bg-brand-soft/60 dark:bg-blue-950/30 border border-border flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-brand dark:text-blue-300 underline flex items-center gap-1 truncate"
                    >
                      <span className="truncate">{doc.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <div className="text-[12px] text-muted-foreground truncate">{doc.url}</div>
                    {doc.snippet && (
                      <div className="text-xs text-zinc-700 dark:text-zinc-300 italic mt-0.5 line-clamp-2">
                        “{doc.snippet}”
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleSaveDoc(doc)}
                    className="rounded-md h-7 px-1.5 text-[12px] font-medium bg-white dark:bg-zinc-800 border border-border hover:bg-highlight shrink-0 cursor-pointer"
                    title="Save to Pinned Official Docs"
                  >
                    <Bookmark className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
