import { FileText, ListChecks, Trash2 } from 'lucide-react';
import { PageHeader } from '@/src/components/PageHeader';
import { Button } from '@/src/components/ui/button';

interface RewriterHeaderProps {
  draftText: string;
  handleClearDraft: () => void;
  handleLoadSample: () => void;
  isAnalyzing: boolean;
  isRewriting: boolean;
  onFactCheck?: () => void;
  comparing: boolean;
}

/** Page title with sample and clear. */
export function RewriterHeader({
  draftText,
  handleClearDraft,
  handleLoadSample,
  isAnalyzing,
  isRewriting,
  onFactCheck,
  comparing,
}: RewriterHeaderProps) {
  return (
    <PageHeader title="Draft Rewriter" description="Adjust the tone, clarity, and commitments in an existing draft.">
      {onFactCheck && (
        <Button variant="outline" onClick={onFactCheck} disabled={isRewriting || !draftText.trim()}>
          <ListChecks /> Fact check {comparing ? 'rewrite' : 'draft'}
        </Button>
      )}
      {draftText.trim() && (
        <Button variant="ghost" onClick={handleClearDraft}>
          <Trash2 />
          Clear
        </Button>
      )}
      <Button variant="outline" onClick={handleLoadSample} disabled={isAnalyzing || isRewriting}>
        <FileText />
        Try a sample
      </Button>
    </PageHeader>
  );
}
