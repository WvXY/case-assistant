import { Button } from '@/src/components/ui/button';
import type { ActiveToolMode } from './types';
import type { SavedOfficialDoc } from './data';
import { ExternalLink, Trash2, X } from 'lucide-react';

interface SavedDocsPanelProps {
  savedDocs: SavedOfficialDoc[];
  setActiveToolMode: (mode: ActiveToolMode) => void;
  handleCopyText: (text: string, id: string, label: string) => void;
  handleInsertDocCitationIntoDraft: (doc: { title: string; url: string; snippet?: string }, sentenceToAppend?: string) => void;
  setSavedDocs: React.Dispatch<React.SetStateAction<SavedOfficialDoc[]>>;
}

export function SavedDocsPanel({
  savedDocs,
  setActiveToolMode,
  handleCopyText,
  handleInsertDocCitationIntoDraft,
  setSavedDocs,
}: SavedDocsPanelProps) {

  return (
    <div className="shrink-0 mb-3 p-3 bg-card border border-border rounded-xl space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Saved docs</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setActiveToolMode('AUDITOR')} title="Close" aria-label="Close">
            <X />
          </Button>
        </div>
      </div>

      {savedDocs.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-2">
          No saved docs yet. Use the bookmark button on any source to keep it here.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
          {savedDocs.map((doc, idx) => (
            <div
              key={doc.id}
              className="rounded-lg p-2 bg-white dark:bg-zinc-950 border border-border flex flex-col justify-between gap-1.5"
            >
              <div>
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
              </div>
              <div className="flex items-center justify-end gap-1 pt-1 border-t border-border">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(`[${idx + 1}] ${doc.title}\n${doc.url}`, `saved-${doc.id}`, 'Saved doc citation')
                  }
                  className="rounded-lg h-7 px-2 text-[12px] font-medium bg-zinc-100 dark:bg-zinc-800 border border-border hover:bg-highlight cursor-pointer"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertDocCitationIntoDraft(doc)}
                  className="rounded-lg h-7 px-2 text-[12px] font-medium bg-brand-soft text-brand border border-border hover:bg-brand hover:text-primary-foreground cursor-pointer"
                >
                  Add to draft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSavedDocs((prev) => prev.filter((item) => item.id !== doc.id))
                  }
                  className="h-7 px-1.5 text-[12px] text-muted-foreground hover:text-danger cursor-pointer"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
