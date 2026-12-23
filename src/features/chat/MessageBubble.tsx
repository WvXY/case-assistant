import { useState } from 'react';
import { Check, Copy, Edit2, ExternalLink, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Textarea } from '@/src/components/ui/textarea';
import { TypingDots } from '@/src/components/AIAnalyzingIndicator';
import { cleanEmailMarkdown } from '@/shared/textFormat';
import type { ChatDialogueMessage } from '@/src/lib/gemini/chat';
import type { RefineAction } from './data';

const REFINEMENTS: { action: RefineAction; label: string; title: string }[] = [
  { action: 'shorter', label: 'Shorter', title: 'Make this reply shorter' },
  { action: 'steps', label: 'As steps', title: 'Turn this reply into numbered steps' },
  { action: 'hold', label: 'Ask to hold', title: 'Ask the customer to wait 2-3 minutes' },
  { action: 'regenerate', label: 'Try again', title: 'Write a new reply' },
];

interface MessageBubbleProps {
  msg: ChatDialogueMessage;
  agentName: string;
  /** The newest message, from the agent: shows the refine buttons. */
  isLatestAgent: boolean;
  isGenerating: boolean;
  isCopied: boolean;
  onCopy: () => void;
  onEdit: (text: string) => void;
  onDelete: () => void;
  onRefine: (action: RefineAction) => void;
}

/** One chat turn: sender and time, text (or inline editor), and its actions. */
export function MessageBubble({
  msg,
  agentName,
  isLatestAgent,
  isGenerating,
  isCopied,
  onCopy,
  onEdit,
  onDelete,
  onRefine,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const isCustomer = msg.role === 'customer';

  const handleStartEdit = () => {
    setEditContent(msg.text);
    setIsEditing(true);
  };
  const handleSaveEdit = () => {
    onEdit(editContent);
    setIsEditing(false);
    setEditContent('');
  };

  return (
    <div className={`flex animate-in fade-in duration-150 ${isCustomer ? 'justify-start' : 'justify-end'}`}>
      <div className={`flex flex-col max-w-[88%] sm:max-w-[78%] ${isCustomer ? 'items-start' : 'items-end'}`}>
        <div className="flex items-center gap-2 mb-1 px-1 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{isCustomer ? 'Customer' : agentName}</span>
          <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>

        <div
          className={`px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap select-text text-foreground ${
            isCustomer ? 'bg-secondary' : 'bg-brand-soft'
          }`}
        >
          {isEditing ? (
            <div className="space-y-2 min-w-[240px]">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={3}
                aria-label="Edit message"
                className="rounded-lg text-sm bg-card border border-border"
              />
              <div className="flex items-center justify-end gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveEdit}>
                  Save
                </Button>
              </div>
            </div>
          ) : msg.text ? (
            <MessageText text={msg.text} />
          ) : isGenerating ? (
            <TypingDots />
          ) : (
            <span className="text-muted-foreground">Empty message</span>
          )}
        </div>

        {!isEditing && msg.text && (
          <div className="flex flex-wrap items-center gap-0.5 mt-1">
            <Button variant={isLatestAgent ? 'outline' : 'ghost'} size="sm" onClick={onCopy}>
              {isCopied ? <Check /> : <Copy />}
              {isCopied ? 'Copied' : 'Copy'}
            </Button>
            {isLatestAgent &&
              REFINEMENTS.map(({ action, label, title }) => (
                <Button key={action} variant="ghost" size="sm" onClick={() => onRefine(action)} disabled={isGenerating} title={title}>
                  {label}
                </Button>
              ))}
            <Button variant="ghost" size="icon-sm" onClick={handleStartEdit} title="Edit" aria-label="Edit message">
              <Edit2 />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={onDelete} className="hover:text-danger" title="Delete" aria-label="Delete message">
              <Trash2 />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Message text as plain text, with raw URLs made clickable. */
function MessageText({ text }: { text: string }) {
  if (!text) return null;
  const parts = cleanEmailMarkdown(text).split(/(https?:\/\/[^\s<)]+)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        if (/^https?:\/\/[^\s<)]+$/.test(part)) {
          return (
            <a
              key={index}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-brand underline underline-offset-2 hover:opacity-80 inline-flex items-center gap-0.5 break-all"
              title={part}
            >
              <span>{part}</span>
              <ExternalLink className="w-2.5 h-2.5 inline shrink-0" />
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}
