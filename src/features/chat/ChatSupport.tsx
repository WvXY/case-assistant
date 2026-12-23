import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { EmptyState } from '@/src/components/EmptyState';
import { Button } from '@/src/components/ui/button';
import { toast } from 'sonner';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { teamNameOf } from '@/src/lib/customization';
import { cleanEmailMarkdown } from '@/shared/textFormat';
import { generateChatChoicesApi, generateChatReplyStream, type ChatDialogueMessage, type ChatMessageChoice } from '@/src/lib/gemini/chat';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import type { LanguageType, UserSettings } from '@/src/types';
import { CHAT_DIRECTNESS, CHAT_EMPATHY, REFINE_DIRECTIVES, SAMPLE_DIALOGUES, emptySession, formatTime, newMessage, type RefineAction, type ResponseLength } from './data';
import { useChatSessions } from './useChatSessions';
import { chatSupportSkill } from './skill';
import { SessionsDrawer } from './SessionsDrawer';
import { ChatHeader } from './ChatHeader';
import { MessageBubble } from './MessageBubble';
import { ChoicesTray } from './ChoicesTray';
import { Composer, type ComposerHandle } from './Composer';

export type { ChatSession } from './data';

interface ChatSupportProps {
  selectedModel?: string;
  onTransferToQuickReply?: (customerText: string, draft: string) => void;
  onTransferToDraftRewriter?: (draftText: string) => void;
  userSettings?: UserSettings;
}

export function ChatSupport({ selectedModel = DEFAULT_MODEL, userSettings }: ChatSupportProps) {
  const {
    sessions,
    activeSession,
    activeSessionId,
    setActiveSessionId,
    updateActiveMessages,
    renameActive,
    addSession,
    replaceActive,
    deleteSession,
  } = useChatSessions();
  const messages = activeSession.messages || [];
  const model = selectedModel || DEFAULT_MODEL;

  const [isSessionsDrawerOpen, setIsSessionsDrawerOpen] = useState(false);
  const [customerInput, setCustomerInput] = useState('');
  const [agentGuidance, setAgentGuidance] = useState('');
  const [responseLength, setResponseLength] = useState<ResponseLength>('CONCISE');
  const [language, setLanguage] = useState<LanguageType>(userSettings?.defaultLanguage ?? 'AUTO');
  const [isGenerating, setIsGenerating] = useState(false);
  const [messageChoices, setMessageChoices] = useState<ChatMessageChoice[]>([]);
  const [isLoadingChoices, setIsLoadingChoices] = useState(false);
  const [isChoicesOpen, setIsChoicesOpen] = useState(false);
  const { copied: copiedId, copy } = useCopyFeedback<string>();

  // A late suggestion from a different conversation must never appear in this one.
  const choicesRun = useRef(0);
  const currentSession = useRef(activeSessionId);
  currentSession.current = activeSessionId;
  useEffect(() => {
    choicesRun.current++;
    setMessageChoices([]);
    setIsChoicesOpen(false);
    setIsLoadingChoices(false);
    setCustomerInput('');
    setAgentGuidance('');
  }, [activeSessionId]);

  const composerRef = useRef<ComposerHandle>(null);
  const focusCustomerInput = () => composerRef.current?.focusCustomerInput();
  const hasContext = Boolean(customerInput.trim() || messages.length > 0 || agentGuidance.trim());

  // --- Scrolling: the composer floats over the feed, so reserve its height below the messages ---
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const composerBoxRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const [composerHeight, setComposerHeight] = useState(220);
  useEffect(() => {
    const el = composerBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setComposerHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);
  useEffect(() => scrollToBottom('auto'), [activeSessionId, scrollToBottom]);

  // When the composer resizes, keep the newest message visible, but only if the user was already at the bottom
  const wasAtBottomRef = useRef(true);
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const onScroll = () => {
      wasAtBottomRef.current = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
    };
    feed.addEventListener('scroll', onScroll, { passive: true });
    return () => feed.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const feed = feedRef.current;
    if (feed && wasAtBottomRef.current) feed.scrollTop = feed.scrollHeight;
  }, [composerHeight]);
  useEffect(() => {
    if (isGenerating) scrollToBottom('smooth');
  }, [messages, isGenerating, scrollToBottom]);

  const agentName = useMemo(() => {
    if (language !== 'AUTO' && userSettings?.names?.[language]?.trim()) return userSettings.names[language]!.trim();
    if (userSettings?.names?.EN?.trim()) return userSettings.names.EN.trim();
    return teamNameOf(userSettings);
  }, [language, userSettings]);

  /** The thread plus the pending customer message (if any), clearing the input. */
  const takeDialogueWithCustomerInput = (): ChatDialogueMessage[] => {
    const text = customerInput.trim();
    if (!text) return [...messages];
    setCustomerInput('');
    return [...messages, newMessage('customer', text)];
  };

  // --- Threads ---
  const handleCreateNewChat = useCallback(() => {
    // Already on an empty thread
    if (messages.length === 0) {
      composerRef.current?.focusCustomerInput();
      return;
    }
    const existingEmpty = sessions.find((s) => !s.messages || s.messages.length === 0);
    setCustomerInput('');
    setAgentGuidance('');
    if (existingEmpty) {
      setActiveSessionId(existingEmpty.id);
    } else {
      addSession(emptySession());
    }
    setTimeout(() => composerRef.current?.focusCustomerInput(), 50);
  }, [messages.length, sessions]); // eslint-disable-line react-hooks/exhaustive-deps

  // "New chat" from the app header
  useEffect(() => {
    window.addEventListener(chatSupportSkill.newSession.event, handleCreateNewChat);
    return () => window.removeEventListener(chatSupportSkill.newSession.event, handleCreateNewChat);
  }, [handleCreateNewChat]);

  const handleDeleteSession = (id: string) => {
    deleteSession(id);
  };

  const handleLoadSample = (index: number) => {
    const sample = SAMPLE_DIALOGUES[index];
    if (!sample) return;
    const baseTime = Date.now();
    const formatted: ChatDialogueMessage[] = sample.messages.map((m, i) => ({
      id: `sample-${Date.now()}-${i}`,
      role: m.role,
      text: m.text,
      timestamp: baseTime - m.delayMinAgo * 60 * 1000,
    }));
    // Fill the current thread if it is empty, otherwise open a new one
    if (messages.length === 0) replaceActive(sample.title, formatted);
    else addSession({ ...emptySession(sample.title), messages: formatted });

    setCustomerInput('');
    setAgentGuidance('');
    setTimeout(() => scrollToBottom('smooth'), 100);
  };

  // --- Generation ---
  /** Streams an agent reply after `history` into a new placeholder message. */
  const streamAgentReply = async (
    history: ChatDialogueMessage[],
    options: { agentNotes: string; responseLength: ResponseLength; customStyleDirective?: string; previousReply?: string }
  ) => {
    const placeholder = newMessage('agent', '');
    updateActiveMessages(() => [...history, placeholder]);
    setIsGenerating(true);
    try {
      await generateChatReplyStream({
        dialogueMessages: history,
        agentNotes: options.agentNotes,
        responseLength: options.responseLength,
        directness: CHAT_DIRECTNESS,
        empathy: CHAT_EMPATHY,
        language,
        agentName,
        userNamesByLanguage: userSettings?.names,
        customStyleDirective: options.customStyleDirective,
        previousReply: options.previousReply,
        model,
        onChunk: (text) => updateActiveMessages((prev) => prev.map((m) => (m.id === placeholder.id ? { ...m, text } : m))),
      });
      return true;
    } catch (err) {
      // A truncated preview must not become a completed agent message in later prompts.
      updateActiveMessages((prev) => prev.filter((m) => m.id !== placeholder.id));
      throw err;
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateReply = async (customNotes?: string, customDirective?: string) => {
    if (isGenerating || isLoadingChoices) return;
    const notes = customNotes !== undefined ? customNotes : agentGuidance.trim();
    if (!customerInput.trim() && messages.length === 0 && !notes) {
      toast.info("Paste the customer's message first");
      focusCustomerInput();
      return;
    }

    const history = takeDialogueWithCustomerInput();
    try {
      await streamAgentReply(history, { agentNotes: notes, responseLength, customStyleDirective: customDirective });
      if (activeSessionId === currentSession.current) setAgentGuidance(prev => prev === agentGuidance ? '' : prev);
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate reply. Please retry.');
    }
  };

  // Ctrl/Cmd + Enter generates
  const generateRef = useRef(handleGenerateReply);
  generateRef.current = handleGenerateReply;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.defaultPrevented && !document.querySelector('[role=dialog]') && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        generateRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  /** Replaces the latest agent reply with a refined one. */
  const handleRefineAgentReply = async (action: RefineAction) => {
    const lastAgentIdx = messages.map((m) => m.role).lastIndexOf('agent');
    if (lastAgentIdx === -1) return;
    const original = messages;
    try {
      await streamAgentReply(messages.slice(0, lastAgentIdx), {
        agentNotes: REFINE_DIRECTIVES[action],
        responseLength: action === 'steps' ? 'STEP_BY_STEP' : 'CONCISE',
        previousReply: action === 'shorter' || action === 'steps' ? messages[lastAgentIdx].text : undefined,
      });
    } catch (e: any) {
      updateActiveMessages(() => original); // keep the reply that was being refined
      toast.error(e.message || 'Failed to refine.');
    }
  };

  const handleGenerateChoices = async () => {
    if (isGenerating || isLoadingChoices) return;
    const rawCustomerText = customerInput.trim();
    const notes = agentGuidance.trim();
    if (!rawCustomerText && messages.length === 0 && !notes) {
      toast.info("Paste the customer's message first");
      focusCustomerInput();
      return;
    }

    const run = ++choicesRun.current;
    setMessageChoices([]);
    setIsLoadingChoices(true);
    setIsChoicesOpen(true);
    try {
      const dialogue = rawCustomerText ? [...messages, newMessage('customer', rawCustomerText, 'temp')] : messages;
      const choices = await generateChatChoicesApi({
        customerChat: rawCustomerText,
        dialogueMessages: dialogue,
        agentNotes: notes,
        language,
        agentName,
        userNamesByLanguage: userSettings?.names,
        model,
      });
      if (choicesRun.current === run) setMessageChoices(choices);
    } catch (err: any) {
      if (choicesRun.current !== run) return;
      toast.error(`Failed to generate choices: ${err?.message || String(err)}`);
    } finally {
      if (choicesRun.current === run) setIsLoadingChoices(false);
    }
  };

  /** Adds an agent message as written (plus any pending customer message). */
  const sendAgentText = (text: string) => {
    const history = takeDialogueWithCustomerInput();
    updateActiveMessages(() => [...history, newMessage('agent', cleanEmailMarkdown(text))]);
    setTimeout(() => scrollToBottom('smooth'), 100);
  };

  const handleSendChoice = (text: string) => {
    if (!text.trim()) return;
    sendAgentText(text.trim());
    setIsChoicesOpen(false);
  };

  const handleInsertChoice = (text: string) => {
    setAgentGuidance(text.trim());
    setIsChoicesOpen(false);
    toast.info('Added to your notes');
    setTimeout(() => composerRef.current?.focusDraftInput(), 50);
  };

  const handleSendDraftDirect = () => {
    const draft = agentGuidance.trim();
    if (!draft) {
      toast.info('Write your notes first');
      composerRef.current?.focusDraftInput();
      return;
    }
    sendAgentText(draft);
    setAgentGuidance('');
  };

  const handleAddCustomerTurn = () => {
    const text = customerInput.trim();
    if (!text) return;
    updateActiveMessages((prev) => [...prev, newMessage('customer', text)]);
    setCustomerInput('');
  };

  const handleCopyFullTranscript = () => {
    if (messages.length === 0) return;
    const formatted = messages
      .map((m) => `[${formatTime(m.timestamp)}] ${m.role === 'customer' ? 'Customer' : agentName}:\n${cleanEmailMarkdown(m.text)}\n`)
      .join('\n');
    copy(formatted, 'Transcript copied', 'transcript');
  };

  return (
    <div className="flex-1 flex min-w-0 overflow-hidden relative gap-3">
      <SessionsDrawer
        isOpen={isSessionsDrawerOpen}
        onClose={() => setIsSessionsDrawerOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelect={setActiveSessionId}
        onDelete={handleDeleteSession}
        onLoadSample={handleLoadSample}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-card border border-border rounded-xl overflow-hidden relative">
        <ChatHeader
          title={activeSession.title}
          onRename={renameActive}
          sessionCount={sessions.length}
          messageCount={messages.length}
          isSessionsDrawerOpen={isSessionsDrawerOpen}
          onOpenSessionsDrawer={() => setIsSessionsDrawerOpen(true)}
          onNewChat={handleCreateNewChat}
          language={language}
          setLanguage={setLanguage}
          onCopyTranscript={handleCopyFullTranscript}
          onClearMessages={() => {
            choicesRun.current++;
            setIsChoicesOpen(false);
            setIsLoadingChoices(false);
            updateActiveMessages(() => []);
          }}
        />

        {/* Message feed */}
        <div
          ref={feedRef}
          className="flex-1 overflow-y-auto px-3 sm:px-4 pt-3 space-y-3 max-w-4xl w-full mx-auto"
          style={{ paddingBottom: composerHeight + 24 }}
        >
          {messages.length === 0 ? (
            <EmptyThread onLoadSample={handleLoadSample} />
          ) : (
            messages.map((msg, index) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                agentName={agentName}
                isLatestAgent={msg.role !== 'customer' && index === messages.length - 1}
                isGenerating={isGenerating}
                isCopied={copiedId === msg.id}
                onCopy={() => copy(cleanEmailMarkdown(msg.text), 'Message copied', msg.id)}
                onEdit={(text) => {
                  updateActiveMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, text: cleanEmailMarkdown(text.trim()) } : m)));
                }}
                onDelete={() => {
                  updateActiveMessages((prev) => prev.filter((m) => m.id !== msg.id));
                }}
                onRefine={handleRefineAgentReply}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Fade behind the floating composer */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-zinc-900 dark:via-zinc-900/80 dark:to-transparent pointer-events-none z-10" />

        <div className="absolute bottom-2 sm:bottom-2.5 px-2 sm:px-4 left-0 right-0 z-20 pointer-events-none">
          <div ref={composerBoxRef} className="max-w-4xl mx-auto space-y-1.5 pointer-events-auto">
            {isChoicesOpen && (
              <ChoicesTray
                choices={messageChoices}
                isLoading={isLoadingChoices}
                onRegenerate={handleGenerateChoices}
                onClose={() => setIsChoicesOpen(false)}
                onInsert={handleInsertChoice}
                onSend={handleSendChoice}
              />
            )}
            <Composer
              ref={composerRef}
              customerInput={customerInput}
              setCustomerInput={setCustomerInput}
              agentGuidance={agentGuidance}
              setAgentGuidance={setAgentGuidance}
              responseLength={responseLength}
              setResponseLength={setResponseLength}
              hasContext={hasContext}
              isGenerating={isGenerating}
              isLoadingChoices={isLoadingChoices}
              onGenerate={() => handleGenerateReply()}
              onQuickStance={(directive) => handleGenerateReply('', directive)}
              onGenerateChoices={handleGenerateChoices}
              onSendDraftDirect={handleSendDraftDirect}
              onAddCustomerTurn={handleAddCustomerTurn}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyThread({ onLoadSample }: { onLoadSample: (index: number) => void }) {
  return (
    <div className="min-h-[300px] h-full">
      <EmptyState
        icon={MessageSquare}
        title="Start with the customer's message"
        description="Paste it below and generate a reply, or try one of these samples."
      >
        {SAMPLE_DIALOGUES.map((s, idx) => (
          <Button key={s.title} variant="outline" onClick={() => onLoadSample(idx)}>
            {s.title}
          </Button>
        ))}
      </EmptyState>
    </div>
  );
}
