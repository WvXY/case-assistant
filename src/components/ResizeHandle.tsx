interface ResizeHandleProps {
  /** 'col' drags left/right between side-by-side panels; 'row' drags up/down between stacked panels. */
  orientation: 'col' | 'row';
  title: string;
  /** Keeps the handle highlighted while dragging. */
  active?: boolean;
  className?: string;
  onMouseDown: (e: React.MouseEvent) => void;
  onTouchStart?: (e: React.TouchEvent) => void;
  onDoubleClick?: () => void;
}

/** The gap between resizable panels, with a small grip that highlights on hover. */
export function ResizeHandle({ orientation, title, active = false, className, ...handlers }: ResizeHandleProps) {
  const isCol = orientation === 'col';
  return (
    <div
      {...handlers}
      title={title}
      className={`group items-center justify-center select-none shrink-0 ${
        isCol ? 'w-3 cursor-col-resize' : 'flex h-3 cursor-row-resize'
      } ${className ?? (isCol ? 'hidden md:flex' : '')}`}
    >
      <div
        className={`rounded-full transition-colors ${isCol ? 'w-1 h-8' : 'h-1 w-8'} ${active ? 'bg-brand' : 'bg-border group-hover:bg-brand'}`}
      />
    </div>
  );
}
