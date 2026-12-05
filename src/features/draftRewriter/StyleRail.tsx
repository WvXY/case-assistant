import { ChevronDown, PanelRightOpen, Wand2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface StyleRailProps {
  draftText: string;
  handleRewrite: () => void;
  handleToggleStyleMinimized: (minimized: boolean) => void;
  isRewriting: boolean;
}

/** The style panel collapsed to a narrow rail. */
export function StyleRail({ draftText, handleRewrite, handleToggleStyleMinimized, isRewriting }: StyleRailProps) {
  return (
    <div className="shrink-0 w-full h-11 pr-1.5 md:ml-3 md:w-11 md:h-full md:pr-0 md:pb-1.5 bg-card border border-border rounded-xl flex md:flex-col items-center justify-between">
      <button
        type="button"
        onClick={() => handleToggleStyleMinimized(false)}
        aria-expanded={false}
        title="Show Style"
        aria-label="Show Style"
        className="flex-1 w-full flex md:flex-col items-center gap-2 px-3 md:px-0 md:py-3 rounded-xl text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <PanelRightOpen className="size-4 shrink-0 max-md:hidden" />
        <ChevronDown className="size-4 shrink-0 md:hidden" />
        <span className="md:[writing-mode:vertical-rl]">Style</span>
      </button>
      <Button size="icon" onClick={handleRewrite} disabled={isRewriting || !draftText.trim()} title="Rewrite draft" aria-label="Rewrite draft">
        <Wand2 />
      </Button>
    </div>
  );
}
