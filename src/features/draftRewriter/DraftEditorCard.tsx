import { Loader2, ListChecks } from 'lucide-react';
import { MinimizeButton } from '@/src/components/PanelPair';
import { Button } from '@/src/components/ui/button';
import { RichChatInput } from '@/src/components/RichChatInput';

interface DraftEditorCardProps {
  draftText: string;
  lastSavedTime: string | null;
  originalWordCount: number;
  setDraftText: (text: string) => void;
  onRun: () => void;
  count: number;
  running: boolean;
  canRun: boolean;
  onShowRewrite?: () => void;
  isRewriting: boolean;
}

export function DraftEditorCard({
  draftText, lastSavedTime, originalWordCount, setDraftText, onRun, count, running, canRun, onShowRewrite, isRewriting,
}: DraftEditorCardProps) {
  return (
    <div className="flex-1 min-w-0 xl:min-w-[300px] flex flex-col xl:h-full min-h-[300px] shrink-0 xl:shrink xl:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
      <div className="h-11 pl-3 pr-2 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <span className="text-sm font-medium shrink-0">Your draft</span>
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-xs text-muted-foreground truncate">
            {originalWordCount} words{lastSavedTime && `, saved ${lastSavedTime}`}
          </span>
          <MinimizeButton />
        </div>
      </div>
      <div className="rounded-lg flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden bg-card">
        <RichChatInput
          value={draftText}
          onChange={setDraftText}
          placeholder="Paste or type the draft you want to improve"
          fontFamily="sans"
          border={true}
          className="w-full flex-1 min-h-0 overflow-y-auto"
          minHeight="100%"
          maxHeight="none"
        />
      </div>
      <div className="p-3 border-t border-border flex flex-wrap items-center justify-end gap-2 shrink-0">
        {onShowRewrite && <Button variant="outline" onClick={onShowRewrite}>{isRewriting ? 'View progress' : 'View rewrite'}</Button>}
        <Button variant="outline" onClick={onRun} disabled={!canRun}>
          {running ? <Loader2 className="animate-spin" /> : <ListChecks />}
          {running ? 'Checking…' : `Run ${count} ${count === 1 ? 'check' : 'checks'}`}
        </Button>
      </div>
    </div>
  );
}
