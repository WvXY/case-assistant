import type { FactCheckResult } from '@/src/lib/gemini';
import type { RightTab, StatusFilter } from './types';

interface SentenceMapProps {
  result: FactCheckResult;
  selectedSentenceId: number | null;
  setSelectedSentenceId: (id: number | null) => void;
  setRightTab: (tab: RightTab) => void;
  setStatusFilter: (filter: StatusFilter) => void;
}

const STATUS: Record<string, { label: string; bar: string; text: string }> = {
  VERIFIED: { label: 'Verified', bar: 'border-l-success', text: 'text-success' },
  NEEDS_NUANCE: { label: 'Needs nuance', bar: 'border-l-warn', text: 'text-warn' },
  INACCURATE: { label: 'Contradicts docs', bar: 'border-l-danger', text: 'text-danger' },
  UNVERIFIED: { label: 'Not found in docs', bar: 'border-l-muted-foreground', text: 'text-muted-foreground' },
};

/** The checked draft, sentence by sentence; clicking one shows its evidence. */
export function SentenceMap({
  result,
  selectedSentenceId,
  setSelectedSentenceId,
  setRightTab,
  setStatusFilter,
}: SentenceMapProps) {
  const select = (id: number) => {
    setSelectedSentenceId(id);
    setRightTab('sentences');
    setStatusFilter('ALL');
    document.getElementById(`fact-sentence-card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="flex-1 w-full overflow-y-auto space-y-1.5 p-1">
      <p className="pb-1 text-xs text-muted-foreground">Select a sentence to see its evidence.</p>
      {result.sentences.map((s) => {
        const status = s.isMeaningful ? STATUS[s.status] : undefined;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => select(s.id)}
            className={`block w-full text-left rounded-md border border-l-[3px] border-border px-3 py-2 text-sm leading-relaxed cursor-pointer transition-colors hover:bg-accent ${
              status ? `text-foreground ${status.bar}` : 'text-muted-foreground'
            } ${selectedSentenceId === s.id ? 'bg-accent' : ''}`}
          >
            {s.originalSentence}
            {status && <span className={`block text-xs ${status.text}`}>{status.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
