import { Button } from '@/src/components/ui/button';
import { splitInternalNote, type QuickGenerationHistoryItem } from './types';

interface HistoryDrawerProps {
  history: QuickGenerationHistoryItem[];
  selectedId: string | null;
  onRestore: (item: QuickGenerationHistoryItem) => void;
  onClear: () => void;
}

/** The last three generations (inputs and outputs), click one to restore it. */
export function HistoryDrawer({ history, selectedId, onRestore, onClear }: HistoryDrawerProps) {
  return (
    <section aria-label="Recent replies" className="bg-card border border-border rounded-xl p-3 mb-3 shrink-0">
      <div className="flex items-center justify-between gap-2 mb-2 min-h-7">
        <h2 className="text-sm font-semibold text-foreground">Recent replies</h2>
        {history.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="text-xs text-muted-foreground">Your last 3 replies will appear here.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {history.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onRestore(item)}
              aria-pressed={selectedId === item.id}
              className={`min-w-0 p-3 rounded-lg border text-left text-xs cursor-pointer transition-colors ${
                selectedId === item.id ? 'bg-brand-soft border-brand/40' : 'border-border hover:bg-accent'
              }`}
            >
              <span className="block text-muted-foreground">
                {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                {item.language !== 'AUTO' && `, ${item.language}`}
              </span>
              <span className="mt-1 block truncate font-medium text-foreground">{item.quickNotes}</span>
              <span className="mt-0.5 line-clamp-2 text-muted-foreground">{splitInternalNote(item.outputEmail).email}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
