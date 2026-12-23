import { forwardRef, useImperativeHandle, useRef } from 'react';
import { ChevronDown, ChevronUp, ClipboardPaste, Loader2, Send } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';
import { toast } from 'sonner';
import { RichChatInput, type RichChatInputRef } from '@/src/components/RichChatInput';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { QUICK_STANCES, type ResponseLength } from './data';

export interface ComposerHandle {
  focusCustomerInput: () => void;
  focusDraftInput: () => void;
}

interface ComposerProps {
  customerInput: string;
  setCustomerInput: (text: string) => void;
  agentGuidance: string;
  setAgentGuidance: (text: string) => void;
  responseLength: ResponseLength;
  setResponseLength: (length: ResponseLength) => void;
  /** There is a customer message, history, or a draft to work from. */
  hasContext: boolean;
  isGenerating: boolean;
  isLoadingChoices: boolean;
  onGenerate: () => void;
  onQuickStance: (directive: string) => void;
  onGenerateChoices: () => void;
  onSendDraftDirect: () => void;
  onAddCustomerTurn: () => void;
}

/** The docked composer: customer message on the left, the agent's draft & instructions on the right. */
export const Composer = forwardRef<ComposerHandle, ComposerProps>(function Composer(
  {
    customerInput,
    setCustomerInput,
    agentGuidance,
    setAgentGuidance,
    responseLength,
    setResponseLength,
    hasContext,
    isGenerating,
    isLoadingChoices,
    onGenerate,
    onQuickStance,
    onGenerateChoices: handleGenerateChoices,
    onSendDraftDirect: handleSendDraftDirect,
    onAddCustomerTurn,
  },
  ref
) {
  const inputRef = useRef<RichChatInputRef>(null);
  const draftInputRef = useRef<RichChatInputRef>(null);
  const [isMinimized, setIsMinimized] = usePersistentState('tsr_chat_composer_minimized', false);
  const openAndFocus = (input: typeof inputRef) => {
    setIsMinimized(false);
    setTimeout(() => input.current?.focus(), 0); // after the inputs are back on screen
  };
  useImperativeHandle(ref, () => ({
    focusCustomerInput: () => openAndFocus(inputRef),
    focusDraftInput: () => openAndFocus(draftInputRef),
  }));

  const pasteCustomerMessage = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setCustomerInput(text);
        inputRef.current?.focus();
      }
    } catch (_) {
      toast.error("Your browser blocked clipboard access. Paste with Ctrl+V or ⌘+V instead.");
    }
  };

  if (isMinimized) {
    return (
      <button
        type="button"
        onClick={() => openAndFocus(inputRef)}
        aria-expanded={false}
        className="w-full h-11 px-3 flex items-center justify-between rounded-xl border border-border bg-card shadow-md text-sm font-medium hover:bg-accent cursor-pointer"
      >
        Write a reply
        <ChevronUp className="size-4 text-muted-foreground" />
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card shadow-md p-3 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="h-7 shrink-0 flex items-center justify-between">
            <span className="text-xs font-medium">Customer's message</span>
            {customerInput.trim() ? (
              <Button variant="ghost" size="sm" onClick={onAddCustomerTurn} title="Add this message to the chat without generating a reply">
                Add without reply
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={pasteCustomerMessage}>
                <ClipboardPaste />
                Paste
              </Button>
            )}
          </div>
          <RichChatInput
            ref={inputRef}
            value={customerInput}
            onChange={setCustomerInput}
            placeholder="Paste what the customer said"
            border={true}
            minHeight="44px"
            maxHeight="140px"
          />
        </div>

        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="h-7 shrink-0 flex items-center justify-between">
            <span className="text-xs font-medium">
              Your notes <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            {agentGuidance.trim() && (
              <Button variant="ghost" size="sm" onClick={handleSendDraftDirect} title="Add your text to the chat unchanged">
                <Send />
                Send as is
              </Button>
            )}
          </div>
          <RichChatInput
            ref={draftInputRef}
            value={agentGuidance}
            onChange={setAgentGuidance}
            placeholder="Points to cover, or a rough draft"
            border={true}
            minHeight="44px"
            maxHeight="140px"
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <span className="text-xs text-muted-foreground shrink-0 mr-1">Reply now with</span>
        {QUICK_STANCES.map((stance) => (
          <Button key={stance.label} variant="outline" size="sm" onClick={() => onQuickStance(stance.directive)} disabled={isGenerating || isLoadingChoices || !hasContext}>
            {stance.label}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          aria-label="Reply length"
          value={responseLength}
          onChange={setResponseLength}
          options={[
            { value: 'CONCISE', label: 'Short' },
            { value: 'BALANCED', label: 'Balanced' },
            { value: 'STEP_BY_STEP', label: 'Steps' },
          ]}
        />
        <div className="flex items-center gap-2 ml-auto">
          <Button variant="outline" size="lg" onClick={handleGenerateChoices} disabled={isGenerating || isLoadingChoices || !hasContext}>
            {isLoadingChoices && <Loader2 className="animate-spin" />}
            Show 3 options
          </Button>
          <Button size="lg" onClick={onGenerate} disabled={isGenerating || isLoadingChoices || !hasContext} title="Generate (Ctrl+Enter or ⌘+Enter)">
            {isGenerating && <Loader2 className="animate-spin" />}
            {isGenerating ? 'Writing…' : 'Generate reply'}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsMinimized(true)} title="Minimize" aria-label="Minimize reply box">
            <ChevronDown />
          </Button>
        </div>
      </div>
    </div>
  );
});
