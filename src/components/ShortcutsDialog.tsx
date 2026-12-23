import { Dialog, DialogContent, DialogTitle } from '@/src/components/ui/dialog';

interface ShortcutsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().includes('MAC');
const MOD = isMac ? '⌘' : 'Ctrl';

const SHORTCUTS = [
  { keys: [MOD, 'K'], description: 'Search tools and actions' },
  { keys: [MOD, 'B'], description: 'Toggle sidebar' },
  { keys: ['Alt', '1–8'], description: 'Switch tool (see search)' },
  { keys: [MOD, 'Enter'], description: 'Generate' },
  { keys: [MOD, 'N'], description: 'New draft or chat' },
  { keys: [MOD, ','], description: 'Open settings' },
  { keys: [MOD, '/'], description: 'Show shortcuts' },
  { keys: ['Esc'], description: 'Close a dialog' },
];

export function ShortcutsDialog({ isOpen, onClose }: ShortcutsDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto max-w-sm bg-card border border-border">
        <DialogTitle className="text-sm font-semibold text-foreground">Keyboard shortcuts</DialogTitle>
        <ul className="divide-y divide-border">
          {SHORTCUTS.map(({ keys, description }) => (
            <li key={description} className="flex items-center justify-between py-2 text-sm text-foreground">
              {description}
              <span className="flex gap-1">
                {keys.map((key) => (
                  <kbd key={key} className="px-1.5 py-0.5 rounded-md border border-border bg-secondary font-sans text-xs">
                    {key}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
