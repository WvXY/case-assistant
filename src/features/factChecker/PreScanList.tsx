import type { ActiveToolMode, LeftViewMode } from './types';
import type { PreScanSummary } from './preScan';
import { Button } from '@/src/components/ui/button';

interface PreScanListProps {
  setLeftViewMode: (mode: LeftViewMode) => void;
  localPreScan: PreScanSummary;
  setQuickClaimQuery: (text: string) => void;
  setActiveToolMode: (mode: ActiveToolMode) => void;
  handleRunClaimLookup: (query?: string) => void;
}

/** The draft split into sentences before checking, so one claim can be looked up on its own. */
export function PreScanList({
  setLeftViewMode,
  localPreScan,
  setQuickClaimQuery,
  setActiveToolMode,
  handleRunClaimLookup,
}: PreScanListProps) {
  return (
    <div className="flex-1 w-full overflow-y-auto">
      <div className="flex items-center justify-between gap-2 pb-2">
        <p className="text-xs text-muted-foreground">Look up one sentence, or check the whole draft below.</p>
        <Button variant="outline" size="sm" onClick={() => setLeftViewMode('editor')}>
          Back to editor
        </Button>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {localPreScan.items.map((item) => (
          <li key={item.index} className="flex items-start justify-between gap-3 px-3 py-2">
            <div className="min-w-0">
              <p className={`text-sm leading-relaxed ${item.isConversational ? 'text-muted-foreground' : 'text-foreground'}`}>{item.text}</p>
              {!item.isConversational && item.hasHighRiskNumbersOrLimits && (
                <span className="text-xs text-warn">Contains a specific limit, number or error code</span>
              )}
            </div>
            {!item.isConversational && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuickClaimQuery(item.text);
                  setActiveToolMode('QUICK_CLAIM');
                  handleRunClaimLookup(item.text);
                }}
              >
                Look up
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
