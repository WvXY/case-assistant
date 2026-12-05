import type { DraftAnalysisResult } from '@/src/lib/gemini';

export interface ScoresViewProps {
  analysisResult: DraftAnalysisResult;
  selectedSuggestions: string[];
  setSelectedSuggestions: React.Dispatch<React.SetStateAction<string[]>>;
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground tabular-nums">{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-secondary overflow-hidden">
        <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

/** The scores tab: directness and sympathy, summary, strengths, and selectable suggestions. */
export function ScoresView({ analysisResult, selectedSuggestions, setSelectedSuggestions }: ScoresViewProps) {
  const { suggestions, strengths } = analysisResult;
  const allSelected = selectedSuggestions.length === suggestions.length;

  return (
    <div className="space-y-4 text-xs animate-in fade-in duration-200">
      <div className="grid grid-cols-2 gap-4">
        <Score label="Directness" value={analysisResult.clarityScore} />
        <Score label="Sympathy" value={analysisResult.toneScore} />
      </div>

      <p className="text-foreground leading-relaxed">{analysisResult.summary}</p>

      {strengths.length > 0 && (
        <section className="space-y-1">
          <h4 className="font-semibold text-foreground">Strengths</h4>
          <ul className="list-disc pl-4 space-y-1 text-muted-foreground leading-relaxed">
            {strengths.slice(0, 3).map((strength, i) => (
              <li key={i}>{strength}</li>
            ))}
          </ul>
        </section>
      )}

      {suggestions.length > 0 && (
        <section className="space-y-2 pt-3 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-foreground">Suggestions</h4>
            <button
              type="button"
              onClick={() => setSelectedSuggestions(allSelected ? [] : [...suggestions])}
              className="font-medium text-brand hover:underline cursor-pointer"
            >
              {allSelected ? 'Clear all' : 'Select all'}
            </button>
          </div>
          <p className="text-muted-foreground">Checked items are used in the rewrite.</p>
          {suggestions.map((suggestion, i) => {
            const isChecked = selectedSuggestions.includes(suggestion);
            return (
              <label
                key={i}
                className={`flex items-start gap-2 p-2 rounded-lg border text-foreground leading-relaxed cursor-pointer transition-colors ${
                  isChecked ? 'bg-brand-soft border-brand/40' : 'border-border hover:bg-accent'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) =>
                    setSelectedSuggestions((prev) =>
                      e.target.checked ? [...prev, suggestion] : prev.filter((s) => s !== suggestion)
                    )
                  }
                  className="mt-0.5 shrink-0 accent-brand cursor-pointer"
                />
                <span>{suggestion}</span>
              </label>
            );
          })}
        </section>
      )}
    </div>
  );
}
