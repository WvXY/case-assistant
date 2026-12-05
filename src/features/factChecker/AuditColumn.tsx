import { MinimizeButton } from '@/src/components/PanelPair';
import type { FactCheckDocCitation, FactCheckResult, FactCheckSentenceItem } from '@/src/lib/gemini';
import type { CitationOutputFormat, FactCheckStats, RightTab, StatusFilter, UniqueDoc } from './types';
import type { SavedOfficialDoc } from './data';
import { CitedEmailView } from './CitedEmailView';
import { DocsListView } from './DocsListView';
import { SentenceCard } from './SentenceCard';
import { CheckCheck, ShieldCheck } from 'lucide-react';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import { EmptyState } from '@/src/components/EmptyState';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';

interface AuditColumnProps {
  setRightTab: (tab: RightTab) => void;
  rightTab: RightTab;
  stats: FactCheckStats;
  allUniqueDocs: UniqueDoc[];
  result: FactCheckResult | null;
  setStatusFilter: (filter: StatusFilter) => void;
  statusFilter: StatusFilter;
  handleApplyOnlyFixesWithoutUrls: () => void;
  handleApplyAllFixesAndCitations: () => void;
  isChecking: boolean;
  filteredSentences: FactCheckSentenceItem[];
  selectedSentenceId: number | null;
  appliedSentenceIds: Record<number, boolean>;
  deepVerifyingSentenceId: number | null;
  setSelectedSentenceId: (id: number | null) => void;
  handleDeepVerifySingleSentence: (item: FactCheckSentenceItem) => void;
  savedDocs: SavedOfficialDoc[];
  handleToggleSaveDoc: (doc: FactCheckDocCitation) => void;
  handleCopyText: (text: string, id: string, label: string) => void;
  copiedId: string | null;
  handleApplySentenceFix: (item: FactCheckSentenceItem) => void;
  formattedOutputText: string;
  setCitationFormat: (format: CitationOutputFormat) => void;
  citationFormat: CitationOutputFormat;
  onTransferToQuickReply: ((emailText: string, replyText: string) => void) | undefined;
  onTransferToDraftRewriter: ((draftText: string) => void) | undefined;
}

export function AuditColumn({
  setRightTab,
  rightTab,
  stats,
  allUniqueDocs,
  result,
  setStatusFilter,
  statusFilter,
  handleApplyOnlyFixesWithoutUrls,
  handleApplyAllFixesAndCitations,
  isChecking,
  filteredSentences,
  selectedSentenceId,
  appliedSentenceIds,
  deepVerifyingSentenceId,
  setSelectedSentenceId,
  handleDeepVerifySingleSentence,
  savedDocs,
  handleToggleSaveDoc,
  handleCopyText,
  copiedId,
  handleApplySentenceFix,
  formattedOutputText,
  setCitationFormat,
  citationFormat,
  onTransferToQuickReply,
  onTransferToDraftRewriter,
}: AuditColumnProps) {

  return (
    <div className="rounded-xl overflow-hidden flex-1 flex flex-col min-w-0 min-h-[420px] lg:min-h-0 shrink-0 lg:shrink bg-card border border-border shadow-sm dark:shadow-none">
      <div className="shrink-0 px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <Segmented
          aria-label="Results"
          value={rightTab}
          onChange={setRightTab}
          options={[
            { value: 'sentences', label: `Findings${result ? ` (${stats.total})` : ''}` },
            { value: 'citedEmail', label: 'Cited draft' },
            { value: 'docsList', label: `Sources${result ? ` (${allUniqueDocs.length})` : ''}` },
          ]}
        />
        <div className="flex items-center gap-2 ml-auto">
          {result && (
            <span className="text-xs text-muted-foreground">
              {stats.backedByDoc} of {stats.meaningful} claims sourced
            </span>
          )}
          <MinimizeButton />
        </div>
      </div>

      {result && rightTab === 'sentences' && (
        <div className="shrink-0 px-3 py-3 border-b border-border space-y-3">
          <p className="text-sm leading-relaxed">{result.summary}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented
              aria-label="Filter findings"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'ALL', label: `All (${stats.total})` },
                { value: 'MEANINGFUL', label: `Claims (${stats.meaningful})` },
                { value: 'VERIFIED', label: `Verified (${stats.verified})` },
                { value: 'ATTENTION', label: `Needs attention (${stats.needsNuance + stats.inaccurate + stats.unverified})` },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              {(stats.needsNuance > 0 || stats.inaccurate > 0) && (
                <Button variant="outline" onClick={handleApplyOnlyFixesWithoutUrls} title="Correct the flagged sentences without adding citations">
                  Apply fixes
                </Button>
              )}
              <Button onClick={handleApplyAllFixesAndCitations}>
                <CheckCheck />
                Apply fixes and citations
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Right Content Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {isChecking ? (
          <AIAnalyzingIndicator title="Checking your draft" subtitle="Comparing each claim with official documentation." />
        ) : !result ? (
          <EmptyState
            icon={ShieldCheck}
            title="Findings will appear here"
            description="Each claim is marked as verified, needing a caveat, or contradicted, with a link to the source."
          />
        ) : rightTab === 'sentences' ? (
          <div className="space-y-3">
            {filteredSentences.map((item) => (
              <SentenceCard key={item.id} item={item} isSelected={selectedSentenceId === item.id} isApplied={!!appliedSentenceIds[item.id]} isDeepVerifying={deepVerifyingSentenceId === item.id} setSelectedSentenceId={setSelectedSentenceId} handleDeepVerifySingleSentence={handleDeepVerifySingleSentence} savedDocs={savedDocs} handleToggleSaveDoc={handleToggleSaveDoc} handleCopyText={handleCopyText} copiedId={copiedId} handleApplySentenceFix={handleApplySentenceFix} />
            ))}
          </div>
        ) : rightTab === 'citedEmail' ? (
          <CitedEmailView handleApplyAllFixesAndCitations={handleApplyAllFixesAndCitations} handleCopyText={handleCopyText} formattedOutputText={formattedOutputText} copiedId={copiedId} setCitationFormat={setCitationFormat} citationFormat={citationFormat} onTransferToQuickReply={onTransferToQuickReply} onTransferToDraftRewriter={onTransferToDraftRewriter} />
        ) : (
          /* Official Docs Consolidated List */
          <DocsListView allUniqueDocs={allUniqueDocs} handleCopyText={handleCopyText} savedDocs={savedDocs} handleToggleSaveDoc={handleToggleSaveDoc} />
        )}
      </div>
    </div>
  );
}
