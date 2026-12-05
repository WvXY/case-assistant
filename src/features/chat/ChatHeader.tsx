import { useState } from 'react';
import { Copy, Edit2, PanelLeft, Plus, Trash2 } from 'lucide-react';
import { LanguageSelect } from '@/src/components/LanguageSelect';
import { Button } from '@/src/components/ui/button';
import type { LanguageType } from '@/src/types';

interface ChatHeaderProps {
  title: string;
  onRename: (title: string) => void;
  sessionCount: number;
  messageCount: number;
  isSessionsDrawerOpen: boolean;
  onOpenSessionsDrawer: () => void;
  onNewChat: () => void;
  language: LanguageType;
  setLanguage: (language: LanguageType) => void;
  onCopyTranscript: () => void;
  onClearMessages: () => void;
}

/** Thread title (click to rename), New, language, copy transcript and clear. */
export function ChatHeader({
  title,
  onRename,
  sessionCount,
  messageCount,
  isSessionsDrawerOpen,
  onOpenSessionsDrawer,
  onNewChat,
  language,
  setLanguage,
  onCopyTranscript,
  onClearMessages,
}: ChatHeaderProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const saveTitle = () => {
    onRename(titleDraft);
    setIsEditingTitle(false);
  };

  return (
    <div className="min-h-14 px-3 py-2 border-b border-border flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {!isSessionsDrawerOpen && (
          <Button variant="outline" onClick={onOpenSessionsDrawer}>
            <PanelLeft />
            Chats ({sessionCount})
          </Button>
        )}
        {isEditingTitle ? (
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveTitle();
              else if (e.key === 'Escape') setIsEditingTitle(false);
            }}
            aria-label="Chat name"
            autoFocus
            className="h-8 w-40 sm:w-64 px-2 text-sm rounded-lg border border-input bg-card"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setTitleDraft(title);
              setIsEditingTitle(true);
            }}
            title="Rename chat"
            className="group h-8 px-1 flex items-center gap-1.5 min-w-0 cursor-pointer"
          >
            <h1 className="text-sm font-semibold truncate">{title || 'New chat'}</h1>
            <Edit2 className="size-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {messageCount > 0 && (
          <>
            <Button variant="ghost" size="icon" onClick={onClearMessages} title="Clear messages" aria-label="Clear messages">
              <Trash2 />
            </Button>
            <Button variant="ghost" size="icon" onClick={onCopyTranscript} title="Copy transcript" aria-label="Copy transcript">
              <Copy />
            </Button>
          </>
        )}
        <LanguageSelect value={language} onChange={setLanguage} />
        <Button variant="outline" onClick={onNewChat}>
          <Plus />
          New chat
        </Button>
      </div>
    </div>
  );
}
