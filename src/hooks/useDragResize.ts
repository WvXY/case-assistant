import { useEffect, useRef, useState } from 'react';

export interface PointerPosition {
  x: number;
  y: number;
}

/** Position of the pointer inside `el` as a percentage of its width ('x') or height ('y'). */
export function percentWithin(el: HTMLElement | null, pos: PointerPosition, axis: 'x' | 'y'): number | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return axis === 'x' ? ((pos.x - rect.left) / rect.width) * 100 : ((pos.y - rect.top) / rect.height) * 100;
}

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Tracks a drag on one of several named resize handles. While a handle is held,
 * `onDrag(key, pointer)` is called on every mouse/touch move and text selection is disabled.
 */
export function useDragResize<K extends string>(onDrag: (key: K, pos: PointerPosition) => void, options: { touch?: boolean } = {}) {
  const [active, setActive] = useState<K | null>(null);
  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;
  const touch = options.touch ?? true;

  useEffect(() => {
    if (!active) return;

    const onMouseMove = (e: MouseEvent) => onDragRef.current(active, { x: e.clientX, y: e.clientY });
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) onDragRef.current(active, { x: e.touches[0].clientX, y: e.touches[0].clientY });
    };
    const stop = () => setActive(null);

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', stop);
    if (touch) {
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', stop);
    }
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', stop);
      document.body.style.userSelect = '';
    };
  }, [active, touch]);

  /** Props to spread on a resize handle. */
  const handleProps = (key: K) => ({
    onMouseDown: (e: React.MouseEvent) => {
      e.preventDefault();
      setActive(key);
    },
    ...(touch
      ? {
          onTouchStart: (e: React.TouchEvent) => {
            e.preventDefault();
            setActive(key);
          },
        }
      : {}),
  });

  return { active, handleProps };
}
