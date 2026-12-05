import { Textarea } from '@/src/components/ui/textarea';
import { SAMPLE_BULLET_NOTES } from './data';
import type { ActiveToolMode } from './types';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface NotesToEmailPanelProps {
  setBulletNotes: (text: string) => void;
  setActiveToolMode: (mode: ActiveToolMode) => void;
  bulletNotes: string;
  handleGenerateDocBackedEmailFromNotes: () => void;
  isDraftingFromNotes: boolean;
}

export function NotesToEmailPanel({
  setBulletNotes,
  setActiveToolMode,
  bulletNotes,
  handleGenerateDocBackedEmailFromNotes,
  isDraftingFromNotes,
}: NotesToEmailPanelProps) {

  return (
    <div className="shrink-0 mb-3 p-3 bg-card border border-border rounded-xl space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Write an email from notes</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setBulletNotes(SAMPLE_BULLET_NOTES)}>
            Try sample notes
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setActiveToolMode('AUDITOR')} title="Close" aria-label="Close">
            <X />
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Textarea
          value={bulletNotes}
          onChange={(e) => setBulletNotes(e.target.value)}
          rows={3}
          aria-label="Notes"
          placeholder={`Key points, one per line\n- What an HTTP 429 response means\n- Retry with exponential backoff`}
          className="flex-1 resize-none"
        />
        <Button size="lg" className="sm:self-end" onClick={handleGenerateDocBackedEmailFromNotes} disabled={isDraftingFromNotes || !bulletNotes.trim()}>
          {isDraftingFromNotes && <Loader2 className="animate-spin" />}
          {isDraftingFromNotes ? 'Writing and checking…' : 'Write email'}
        </Button>
      </div>
    </div>
  );
}
