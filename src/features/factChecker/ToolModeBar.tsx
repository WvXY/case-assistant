import type { ActiveToolMode } from './types';
import type { SavedOfficialDoc } from './data';
import { FileText } from 'lucide-react';
import { PageHeader } from '@/src/components/PageHeader';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';

interface ToolModeBarProps {
  setActiveToolMode: (mode: ActiveToolMode) => void;
  activeToolMode: ActiveToolMode;
  savedDocs: SavedOfficialDoc[];
  handleLoadSample: () => void;
}

/** Page title with the tool switcher. */
export function ToolModeBar({ setActiveToolMode, activeToolMode, savedDocs, handleLoadSample }: ToolModeBarProps) {
  return (
    <PageHeader title="Fact Checker" description="Check a draft against official documentation and add citations.">
      <Button variant="outline" onClick={handleLoadSample}>
        <FileText />
        Try a sample
      </Button>
      <Segmented
        aria-label="Tool"
        value={activeToolMode}
        onChange={setActiveToolMode}
        options={[
          { value: 'AUDITOR', label: 'Check a draft' },
          { value: 'QUICK_CLAIM', label: 'Look up a claim' },
          { value: 'NOTES_TO_EMAIL', label: 'Write from notes' },
          { value: 'SAVED_DOCS', label: `Saved docs (${savedDocs.length})` },
        ]}
      />
    </PageHeader>
  );
}
