import { MinimizeButton } from '@/src/components/PanelPair';
import type { FactCheckResult } from '@/src/lib/gemini';
import { DRAFT_SOURCES, type DraftSource } from '@/src/skills/registry';
import type { ActiveToolMode, DomainPreset, LeftViewMode, RightTab, StatusFilter } from './types';
import type { PreScanSummary } from './preScan';
import { PreScanList } from './PreScanList';
import { SentenceMap } from './SentenceMap';
import { Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { Segmented } from '@/src/components/ui/segmented';
import { Textarea } from '@/src/components/ui/textarea';
import { Button } from '@/src/components/ui/button';

interface InputColumnProps {
  handlePullFromWorkspaceModule: (source: DraftSource) => void;
  setLeftViewMode: (mode: LeftViewMode) => void;
  leftViewMode: LeftViewMode;
  localPreScan: PreScanSummary;
  result: FactCheckResult | null;
  inputText: string;
  setInputText: (text: string) => void;
  setResult: (result: FactCheckResult | null) => void;
  domainContext: string;
  setDomainContext: (value: string) => void;
  domainPresets: DomainPreset[];
  strictOfficialOnly: boolean;
  setStrictOfficialOnly: (value: boolean) => void;
  setQuickClaimQuery: (text: string) => void;
  setActiveToolMode: (mode: ActiveToolMode) => void;
  handleRunClaimLookup: (query?: string) => void;
  selectedSentenceId: number | null;
  setSelectedSentenceId: (id: number | null) => void;
  setRightTab: (tab: RightTab) => void;
  setStatusFilter: (filter: StatusFilter) => void;
  onTransferToDraftRewriter: ((draftText: string) => void) | undefined;
  handleRunFactCheck: (overrideText?: string) => void;
  isChecking: boolean;
}

export function InputColumn({
  handlePullFromWorkspaceModule,
  setLeftViewMode,
  leftViewMode,
  localPreScan,
  result,
  inputText,
  setInputText,
  setResult,
  domainContext,
  setDomainContext,
  domainPresets,
  strictOfficialOnly,
  setStrictOfficialOnly,
  setQuickClaimQuery,
  setActiveToolMode,
  handleRunClaimLookup,
  selectedSentenceId,
  setSelectedSentenceId,
  setRightTab,
  setStatusFilter,
  onTransferToDraftRewriter,
  handleRunFactCheck,
  isChecking,
}: InputColumnProps) {

  return (
    <div className="rounded-xl overflow-hidden flex-1 flex flex-col min-w-0 min-h-[480px] lg:min-h-0 shrink-0 lg:shrink bg-card border border-border shadow-sm dark:shadow-none">
      <div className="shrink-0 px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <Segmented
          aria-label="Draft view"
          value={leftViewMode === 'highlighted' && !result ? 'editor' : leftViewMode}
          onChange={setLeftViewMode}
          options={[
            { value: 'editor', label: 'Draft' },
            { value: 'preScan', label: `Claims (${localPreScan.meaningfulCount})`, title: 'Claims found in your draft' },
            ...(result && result.sentences.length > 0 ? [{ value: 'highlighted' as const, label: 'Highlights' }] : []),
          ]}
        />
        <div className="flex items-center gap-1">
          <select
            value=""
            onChange={(e) => {
              const source = DRAFT_SOURCES.find(item => item.value === e.target.value);
              if (source) handlePullFromWorkspaceModule(source);
            }}
            aria-label="Import a draft from another tool"
            className="h-8 px-2 rounded-lg border border-border bg-card text-xs cursor-pointer"
          >
            <option value="">Import from…</option>
            {DRAFT_SOURCES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          {inputText && (
            <Button
              variant="ghost"
              size="icon"
              title="Clear draft and results"
              aria-label="Clear draft and results"
              onClick={() => {
                setInputText('');
                setResult(null);
                setLeftViewMode('editor');
              }}
            >
              <Trash2 />
            </Button>
          )}
          <MinimizeButton />
        </div>
      </div>

      {/* Body: Raw Editor OR Instant Local Pre-Scan OR Interactive Highlighted Sentence Map */}
      <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden">
        {leftViewMode === 'preScan' ? (
          <PreScanList setLeftViewMode={setLeftViewMode} localPreScan={localPreScan} setQuickClaimQuery={setQuickClaimQuery} setActiveToolMode={setActiveToolMode} handleRunClaimLookup={handleRunClaimLookup} />
        ) : leftViewMode === 'editor' || !result ? (
          <Textarea
            value={inputText}
            onChange={(e) => { setInputText(e.target.value); setResult(null); }}
            aria-label="Draft to check"
            placeholder="Paste the draft you want to check"
            className="flex-1 resize-none p-3 md:text-sm leading-relaxed"
          />
        ) : (
          <SentenceMap result={result} selectedSentenceId={selectedSentenceId} setSelectedSentenceId={setSelectedSentenceId} setRightTab={setRightTab} setStatusFilter={setStatusFilter} />
        )}
      </div>

      <div className="shrink-0 p-3 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <label className="flex items-center gap-2 flex-1 min-w-56">
            <span className="text-muted-foreground shrink-0">Check against</span>
            <select
              value={domainContext}
              onChange={(e) => setDomainContext(e.target.value)}
              className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-input bg-card cursor-pointer"
            >
              {domainPresets.map((preset) => (
                <option key={preset.id} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={strictOfficialOnly}
              onChange={(e) => setStrictOfficialOnly(e.target.checked)}
              className="accent-brand size-4 cursor-pointer"
            />
            Official docs only
          </label>
        </div>
        <div className="flex items-center justify-end gap-2">
          {onTransferToDraftRewriter && inputText.trim() && (
            <Button variant="outline" size="lg" onClick={() => onTransferToDraftRewriter(inputText)}>
              Edit in Rewriter
            </Button>
          )}
          <Button size="lg" onClick={() => handleRunFactCheck()} disabled={isChecking || !inputText.trim()}>
            {isChecking ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
            {isChecking ? 'Checking…' : 'Check facts'}
          </Button>
        </div>
      </div>
    </div>
  );
}
