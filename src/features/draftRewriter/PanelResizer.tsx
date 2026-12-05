import { ResizeHandle } from '@/src/components/ResizeHandle';

interface PanelResizerProps {
  active: boolean;
  /** 'md' shows from the md breakpoint up, 'xl' from xl up. */
  breakpoint: 'md' | 'xl';
  title: string;
  onMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
}

/** Column divider between rewriter panels: drag to resize, double-click to reset. */
export function PanelResizer({ breakpoint, ...props }: PanelResizerProps) {
  return <ResizeHandle orientation="col" className={breakpoint === 'xl' ? 'hidden xl:flex' : 'hidden md:flex'} {...props} />;
}
