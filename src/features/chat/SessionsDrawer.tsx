import { PanelLeftClose, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { SAMPLE_DIALOGUES, type ChatSession } from './data';

interface SessionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onLoadSample: (index: number) => void;
}

/** Collapsible list of saved chats, with sample conversations below. */
export function SessionsDrawer({ isOpen, onClose, sessions, activeSessionId, onSelect, onDelete, onLoadSample }: SessionsDrawerProps) {
  if (!isOpen) return null;

  return (
    <aside aria-label="Chats" className="w-56 sm:w-64 shrink-0 z-20 flex flex-col overflow-hidden rounded-lg border border-border bg-card">
      <div className="h-12 px-3 shrink-0 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Chats</h2>
        <Button variant="ghost" size="icon-sm" onClick={onClose} title="Hide chats" aria-label="Hide chats">
          <PanelLeftClose />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {sessions.map((session) => {
          const isActive = session.id === activeSessionId;
          const count = session.messages?.length || 0;
          return (
            <div key={session.id} className={`group flex items-center rounded-md pr-1 ${isActive ? 'bg-brand-soft' : 'hover:bg-accent'}`}>
              <button
                type="button"
                onClick={() => onSelect(session.id)}
                aria-current={isActive || undefined}
                className="min-w-0 flex-1 px-2 py-1.5 text-left cursor-pointer"
              >
                <span className="block truncate text-xs font-medium text-foreground">{session.title || 'Untitled chat'}</span>
                <span className="block text-[12px] text-muted-foreground">
                  {count} {count === 1 ? 'message' : 'messages'},{' '}
                  {new Date(session.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onDelete(session.id)}
                className="text-muted-foreground hover:text-danger md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                title="Delete chat"
                aria-label={`Delete chat: ${session.title || 'Untitled chat'}`}
              >
                <Trash2 />
              </Button>
            </div>
          );
        })}
      </div>

      <div className="p-2 border-t border-border">
        <h3 className="px-2 py-1 text-[12px] text-muted-foreground">Try a sample</h3>
        {SAMPLE_DIALOGUES.map((sample, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onLoadSample(i)}
            className="block w-full truncate rounded-md px-2 py-1.5 text-left text-xs text-foreground hover:bg-accent cursor-pointer"
          >
            {sample.title}
          </button>
        ))}
      </div>
    </aside>
  );
}
