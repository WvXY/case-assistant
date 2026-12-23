import type { FactCheckDocCitation, FactCheckSentenceItem } from '@/src/lib/gemini';
import type { SavedOfficialDoc } from './data';
import { ArrowRight, BookOpen, Bookmark, BookmarkCheck, Check, Copy, ExternalLink, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

interface SentenceCardProps {
  item: FactCheckSentenceItem;
  setSelectedSentenceId: (id: number | null) => void;
  isSelected: boolean;
  isDeepVerifying: boolean;
  handleDeepVerifySingleSentence: (item: FactCheckSentenceItem) => void;
  savedDocs: SavedOfficialDoc[];
  handleToggleSaveDoc: (doc: FactCheckDocCitation) => void;
  handleCopyText: (text: string, id: string, label: string) => void;
  copiedId: string | null;
  handleApplySentenceFix: (item: FactCheckSentenceItem) => void;
  isApplied: boolean;
}

export function SentenceCard({
  item,
  setSelectedSentenceId,
  isSelected,
  isDeepVerifying,
  handleDeepVerifySingleSentence,
  savedDocs,
  handleToggleSaveDoc,
  handleCopyText,
  copiedId,
  handleApplySentenceFix,
  isApplied,
}: SentenceCardProps) {
  const showFixSuggestion =
    item.isMeaningful && item.suggestedRevision && item.suggestedRevision.trim() !== item.originalSentence.trim();
  return (
    <div
      id={`fact-sentence-card-${item.id}`}
      key={item.id}
      onClick={() => setSelectedSentenceId(item.id)}
      className={`rounded-lg border border-border bg-card transition-all ${
        isSelected
          ? 'border-brand'
          : ''
      }`}
    >
      {/* Sentence Card Header */}
      <div className="px-3 py-1.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {<StatusBadge status={item.status} isMeaningful={item.isMeaningful} />}
        </div>
        <div className="flex items-center gap-2">
          {item.isMeaningful && (
            <>
              {item.status !== 'UNVERIFIED' && (
                <span className="text-[12px] font-medium text-muted-foreground">
                  {item.confidence}% confident
                </span>
              )}
              <button
                type="button"
                disabled={isDeepVerifying}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeepVerifySingleSentence(item);
                }}
                className="rounded-lg h-7 px-2 text-[12px] font-semibold bg-card text-brand dark:text-blue-300 border border-border hover:bg-brand-soft flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Run a dedicated deep Google Search for additional official documentation on this specific sentence"
              >
                {isDeepVerifying ? (
                  <>
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>Search again</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sentence Card Content */}
      <div className="p-3 space-y-2.5">
        {/* Original Sentence */}
        <div className="rounded-lg p-2.5 bg-muted dark:bg-zinc-950 border border-border text-xs sm:text-sm font-medium text-foreground dark:text-zinc-100 leading-relaxed">
          “{item.originalSentence}”
        </div>

        {item.isMeaningful ? (
          <>
            {/* Audit Explanation */}
            {item.explanation && (
              <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                <span className="font-semibold text-[12px] text-foreground mr-1.5">
                  Finding:
                </span>
                {item.explanation}
              </div>
            )}

            {/* Official Documentation Backing Box */}
            <div className="space-y-2 pt-1">
              <div className="text-[12px] font-semibold text-brand  flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                <span>Sources ({item.officialDocs.length})</span>
              </div>

              {item.officialDocs.length > 0 ? (
                <div className="space-y-2">
                  {item.officialDocs.map((doc, dIdx) => {
                    const plainTextCitation = `[${doc.refIndex || dIdx + 1}] ${doc.title}\n${doc.url}`;
                    const copyKey = `doc-${item.id}-${dIdx}`;
                    const isSaved = savedDocs.some((sd) => sd.url === doc.url);

                    return (
                      <div
                        key={dIdx}
                        className="rounded-xl p-2.5 bg-brand-soft/50 dark:bg-blue-950/30 border border-border dark:border-blue-800 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="rounded-lg px-1.5 py-0.2 bg-brand text-primary-foreground text-[12px] font-semibold">
                                [{doc.refIndex || dIdx + 1}] {doc.domain || 'Official Doc'}
                              </span>
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-xs font-semibold text-foreground hover:text-brand dark:hover:text-blue-300 underline inline-flex items-center gap-1 break-all"
                              >
                                <span>{doc.title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            </div>
                            {doc.url && (
                              <div className="text-[12px] text-muted-foreground truncate mt-0.5">
                                {doc.url}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleSaveDoc(doc);
                              }}
                              className={`rounded-md h-7 px-1.5 text-[12px] font-medium border border-border flex items-center cursor-pointer ${
                                isSaved
                                  ? 'bg-highlight text-foreground'
                                  : 'bg-white dark:bg-zinc-800 text-foreground hover:bg-accent'
                              }`}
                              title={isSaved ? 'Saved in Official Docs Library' : 'Bookmark this official doc'}
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3 h-3" />
                              ) : (
                                <Bookmark className="w-3 h-3" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyText(plainTextCitation, copyKey, 'Official doc citation');
                              }}
                              className="rounded-lg h-7 px-2 text-[12px] font-medium bg-white dark:bg-zinc-800 text-foreground border border-border hover:bg-accent flex items-center gap-1 cursor-pointer"
                              title="Copy formatted plain-text citation"
                            >
                              {copiedId === copyKey ? (
                                <>
                                  <Check className="w-2.5 h-2.5 text-emerald-600" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-2.5 h-2.5" />
                                  <span>Cite</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {doc.snippet && (
                          <p className="text-xs text-zinc-700 dark:text-zinc-300 bg-white/80 dark:bg-zinc-900/80 p-2 border-l border-brand italic leading-relaxed">
                            “{doc.snippet}”
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-lg p-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-600 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>No source found yet.</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeepVerifySingleSentence(item);
                    }}
                    className="rounded-lg px-2 py-0.5 text-[12px] font-semibold bg-brand text-primary-foreground border border-border cursor-pointer shrink-0"
                  >
                    Find a source
                  </button>
                </div>
              )}
            </div>

            {/* Suggested Suggested wording */}
            {showFixSuggestion && (
              <div className="rounded-xl p-2.5 bg-muted border border-border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-brand flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Suggested wording</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApplySentenceFix(item);
                    }}
                    className={`rounded-lg h-7 px-2.5 text-[12px] font-semibold border border-border flex items-center gap-1 cursor-pointer transition-all ${
                      isApplied
                        ? 'bg-success-soft text-success'
                        : 'bg-highlight text-foreground hover:bg-highlight-hover shadow-xs'
                    }`}
                  >
                    {isApplied ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Applied</span>
                      </>
                    ) : (
                      <>
                        <ArrowRight className="w-3 h-3" />
                        <span>Use this wording</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs font-medium text-foreground leading-relaxed">
                  {item.suggestedRevision}
                </p>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-muted-foreground italic">
            Greeting or sign-off, so there's nothing to check.
          </p>
        )}
      </div>
    </div>
  );
}
