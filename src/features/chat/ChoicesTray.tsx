import { Copy, Loader2, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import type { ChatMessageChoice } from '@/src/lib/gemini';

interface ChoicesTrayProps {
  choices: ChatMessageChoice[];
  isLoading: boolean;
  onRegenerate: () => void;
  onClose: () => void;
  onInsert: (text: string) => void;
  onSend: (text: string) => void;
}

/** Three short reply options; each can be copied, inserted into the draft, or sent. */
export function ChoicesTray({ choices, isLoading, onRegenerate, onClose, onInsert, onSend }: ChoicesTrayProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2 animate-fade-scale">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Reply options</h3>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onRegenerate} disabled={isLoading}>
            <RotateCcw />
            Try again
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onClose} title="Close" aria-label="Close reply options">
            <X />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="p-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-4 h-4 text-brand animate-spin" />
          Writing 3 options…
        </div>
      ) : choices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 max-h-[40vh] overflow-y-auto">
          {choices.map((choice, i) => (
            <div key={choice.id || i} className="rounded-lg p-3 border border-border bg-background flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">{choice.badge || `Option ${i + 1}`}</span>
              <p className="flex-1 text-sm leading-relaxed text-foreground">{choice.text}</p>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="mr-auto"
                  onClick={() => {
                    navigator.clipboard.writeText(choice.text);
                    toast.success('Reply copied');
                  }}
                  title="Copy"
                  aria-label="Copy reply"
                >
                  <Copy />
                </Button>
                <Button variant="outline" size="sm" onClick={() => onInsert(choice.text)} title="Put this in your notes to edit it">
                  Edit
                </Button>
                <Button size="sm" onClick={() => onSend(choice.text)} title="Add this reply to the conversation">
                  Use
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="p-3 text-center text-xs text-muted-foreground">No options yet. Paste a customer message and try again.</p>
      )}
    </div>
  );
}
