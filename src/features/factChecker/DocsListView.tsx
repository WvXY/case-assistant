import type { FactCheckDocCitation } from '@/src/lib/gemini';
import type { UniqueDoc } from './types';
import type { SavedOfficialDoc } from './data';
import { Bookmark, BookmarkCheck, Copy } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface DocsListViewProps {
  allUniqueDocs: UniqueDoc[];
  handleCopyText: (text: string, id: string, label: string) => void;
  savedDocs: SavedOfficialDoc[];
  handleToggleSaveDoc: (doc: FactCheckDocCitation) => void;
}

const citation = (doc: UniqueDoc) => `[${doc.refIndex}] ${doc.title}\n${doc.url}`;

/** Every source found for the draft. */
export function DocsListView({ allUniqueDocs, handleCopyText, savedDocs, handleToggleSaveDoc }: DocsListViewProps) {
  if (allUniqueDocs.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">No sources were found for this draft.</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => handleCopyText(allUniqueDocs.map(citation).join('\n\n'), 'all-docs', 'Sources')}>
          <Copy />
          Copy all
        </Button>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {allUniqueDocs.map((doc) => {
          const isSaved = savedDocs.some((saved) => saved.url === doc.url);
          return (
            <li key={doc.refIndex} className="flex items-start gap-2 p-3">
              <div className="min-w-0 flex-1 space-y-1 text-xs">
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={doc.url}
                  className="block text-sm font-medium text-foreground hover:text-brand hover:underline break-words"
                >
                  [{doc.refIndex}] {doc.title}
                </a>
                <p className="text-muted-foreground">
                  {doc.domain}, used for {doc.sentenceIds.length === 1 ? 'sentence' : 'sentences'} {doc.sentenceIds.join(', ')}
                </p>
                {doc.snippet && <p className="text-muted-foreground leading-relaxed">“{doc.snippet}”</p>}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => handleToggleSaveDoc(doc)}
                aria-pressed={isSaved}
                title={isSaved ? 'Remove from saved docs' : 'Save this doc'}
                aria-label={isSaved ? 'Remove from saved docs' : 'Save this doc'}
              >
                {isSaved ? <BookmarkCheck className="text-brand" /> : <Bookmark />}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => handleCopyText(citation(doc), `doc-idx-${doc.refIndex}`, 'Source')}
                title="Copy"
                aria-label="Copy source"
              >
                <Copy />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
