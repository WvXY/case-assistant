import { useEffect, useRef, useState } from 'react';
import { Search, type LucideIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { filterCommands } from '@/src/lib/workspaceNavigation';
import type { ThemeColor } from '@/src/types';

export interface Command {
  label: string;
  keywords: string;
  shortcut?: string;
  color?: ThemeColor;
  Icon: LucideIcon;
  run: () => void;
}

export function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const matches = filterCommands(commands, query);
  const active = matches[index];
  useEffect(() => {
    list.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  }, [index, query]);

  function execute(command: Command) {
    onClose();
    command.run();
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <div className="flex items-center gap-3 pl-4 pr-12 border-b border-border">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <input
            autoFocus role="combobox" aria-label="Search tools and actions" autoComplete="off" aria-expanded
            aria-controls="commands" aria-activedescendant={active ? `cmd-${index}` : undefined}
            className="flex-1 min-w-0 h-12 outline-none bg-transparent" placeholder="Search tools and actions…"
            value={query} onChange={e => { setQuery(e.target.value); setIndex(0); }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || !matches.length) return;
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex((index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
              } else if (e.key === 'Enter' && active) {
                e.preventDefault();
                e.stopPropagation();
                execute(active);
              }
            }}
          />
        </div>
        <div role="listbox" id="commands" ref={list} aria-label="Commands" className="p-1.5 max-h-[55dvh] overflow-y-auto">
          {matches.map(({ label, shortcut, Icon, color }, i) => (
            <div key={label} id={`cmd-${i}`} role="option" aria-selected={i === index} data-theme-color={color}
              onPointerMove={() => setIndex(i)} onClick={() => execute(matches[i])}
              className="flex items-center gap-3 px-3 h-10 rounded-lg cursor-pointer aria-selected:bg-brand-soft aria-selected:text-brand">
              <Icon className={`size-4 shrink-0 ${color ? 'text-brand' : ''}`} />{label}
              {shortcut && <kbd className="ml-auto font-sans text-xs text-muted-foreground">{shortcut}</kbd>}
            </div>
          ))}
        </div>
        {!matches.length && <p role="status" className="text-muted-foreground text-center p-5">No matching commands</p>}
      </DialogContent>
    </Dialog>
  );
}
