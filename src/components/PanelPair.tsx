import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { useMinWidth } from '@/src/hooks/useMediaQuery';
import { usePersistentState } from '@/src/hooks/usePersistentState';

type Side = 'left' | 'right';

/** Where each tool remembers which of its two panels is minimized. */
export const MINIMIZED_PANEL_KEYS = {
  quickReply: 'tsr_quick_minimized_panel',
  draftRewriter: 'draft_rewriter_minimized_panel',
  closingCase: 'tsr_closing_minimized_panel',
  escalation: 'tsr_escalation_minimized_panel',
  factChecker: 'tsr_fact_minimized_panel',
} as const;

interface PanelContextValue {
  side: Side;
  label: string;
  isSideBySide: boolean;
  minimize: () => void;
}

const PanelContext = createContext<PanelContextValue | null>(null);

/** Header button that minimizes the panel it sits in. */
export function MinimizeButton() {
  const panel = useContext(PanelContext);
  if (!panel) return null;
  const Icon = !panel.isSideBySide ? ChevronUp : panel.side === 'left' ? PanelLeftClose : PanelRightClose;
  const label = `Minimize ${panel.label}`;
  return (
    <Button data-minimize variant="ghost" size="icon-sm" onClick={panel.minimize} title={label} aria-label={label}>
      <Icon />
    </Button>
  );
}

interface PanelConfig {
  label: string;
  content: ReactNode;
  /** Reopens the panel when this changes to something truthy, so new content is never left hidden. */
  revealOn?: unknown;
}

interface PanelPairProps {
  storageKey: string;
  /** Window width from which the panels sit side by side; below it they stack. */
  sideBySideFrom: number;
  left: PanelConfig;
  right: PanelConfig;
  /** Drag handle between the panels. Without one, the parent's gap separates them. */
  handle?: ReactNode;
}

/** Two panels, either of which can be minimized to a slim bar while the other fills the space. */
export function PanelPair({ storageKey, sideBySideFrom, left, right, handle }: PanelPairProps) {
  const [minimized, setMinimized] = usePersistentState<string>(storageKey, '');
  const isSideBySide = useMinWidth(sideBySideFrom);

  const panel = (side: Side, config: PanelConfig) => (
    <Panel
      {...config}
      side={side}
      isSideBySide={isSideBySide}
      isMinimized={minimized === side}
      fills={isSideBySide && minimized !== '' && minimized !== side}
      hasHandle={!!handle}
      onMinimizedChange={(next) => setMinimized((current) => (next ? side : current === side ? '' : current))}
    />
  );

  return (
    <>
      {panel('left', left)}
      {!minimized && handle}
      {panel('right', right)}
    </>
  );
}

interface PanelProps extends PanelConfig {
  side: Side;
  isSideBySide: boolean;
  isMinimized: boolean;
  fills: boolean;
  hasHandle: boolean;
  onMinimizedChange: (minimized: boolean) => void;
}

function Panel({ label, content, revealOn, side, isSideBySide, isMinimized, fills, hasHandle, onMinimizedChange }: PanelProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLButtonElement>(null);
  const toggledByUser = useRef(false);
  const lastRevealOn = useRef(revealOn);

  useEffect(() => {
    if (Object.is(lastRevealOn.current, revealOn)) return;
    lastRevealOn.current = revealOn;
    if (revealOn) onMinimizedChange(false);
  }, [revealOn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep keyboard focus on the control that replaced the one just used
  useEffect(() => {
    if (!toggledByUser.current) return;
    toggledByUser.current = false;
    (isMinimized ? railRef.current : contentRef.current?.querySelector<HTMLElement>('[data-minimize]'))?.focus();
  }, [isMinimized]);

  const toggle = (next: boolean) => {
    toggledByUser.current = true;
    onMinimizedChange(next);
  };

  const Icon = !isSideBySide ? ChevronDown : side === 'left' ? PanelLeftOpen : PanelRightOpen;

  return (
    <>
      {isMinimized && (
        <button
          ref={railRef}
          type="button"
          onClick={() => toggle(false)}
          aria-expanded={false}
          aria-label={`Show ${label}`}
          title={`Show ${label}`}
          className={`shrink-0 flex items-center gap-2 rounded-xl border border-border bg-card text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
            isSideBySide ? `w-11 flex-col py-3 ${hasHandle ? (side === 'left' ? 'mr-3' : 'ml-3') : ''}` : 'w-full h-11 px-3'
          }`}
        >
          <Icon className="size-4 shrink-0" />
          <span className={isSideBySide ? '[writing-mode:vertical-rl]' : ''}>{label}</span>
        </button>
      )}
      {/* Hidden rather than unmounted, so text, scroll position and undo history survive */}
      <div ref={contentRef} className={isMinimized ? 'hidden' : `contents ${fills ? '*:!flex-1 *:!w-auto *:!min-w-0' : ''}`}>
        <PanelContext.Provider value={{ side, label, isSideBySide, minimize: () => toggle(true) }}>{content}</PanelContext.Provider>
      </div>
    </>
  );
}
