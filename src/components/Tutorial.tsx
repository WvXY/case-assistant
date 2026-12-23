import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { TUTORIAL_STEPS, type TutorialStep } from '@/src/lib/tutorial';

interface TutorialProps {
  /** Opens the screen a step describes. */
  onShowStep: (step: TutorialStep) => void;
  onClose: () => void;
}

/** Outlines the step's element, including one that appears later, such as in a lazily loaded tool. */
function useHighlight(target?: string) {
  useEffect(() => {
    if (!target) return;
    let current: HTMLElement | undefined;
    const update = () => {
      // The sidebar and the phone header share targets. Only one of them is displayed.
      const next = [...document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)].find(el => el.offsetParent);
      if (next === current) return;
      current?.removeAttribute('data-tour-active');
      next?.setAttribute('data-tour-active', '');
      next?.scrollIntoView({ block: 'nearest' });
      current = next;
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      current?.removeAttribute('data-tour-active');
    };
  }, [target]);
}

/** A guided tour that leaves the app usable, so people can try each step as they read it. */
export function Tutorial({ onShowStep, onClose }: TutorialProps) {
  const [index, setIndex] = useState(0);
  const nextButton = useRef<HTMLButtonElement>(null);
  const step = TUTORIAL_STEPS[index];
  const isFirst = index === 0;
  const isLast = index === TUTORIAL_STEPS.length - 1;
  useHighlight(step.target);
  useEffect(() => nextButton.current?.focus({ preventScroll: true }), [index]);

  function goTo(next: number) {
    setIndex(next);
    onShowStep(TUTORIAL_STEPS[next]);
  }

  // Not a dialog: the app and its keyboard shortcuts stay available during the tour.
  return (
    <section
      aria-label="Tutorial"
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } }}
      className={`absolute inset-x-3 bottom-3 z-40 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl sm:bottom-5 sm:w-88 ${step.side === 'left' ? 'sm:left-5 sm:right-auto' : 'sm:left-auto sm:right-5'}`}
    >
      <div aria-live="polite">
        <p className="text-xs text-muted-foreground">Step {index + 1} of {TUTORIAL_STEPS.length}</p>
        <h2 className="mt-1 pr-8 text-sm font-semibold">{step.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        {isFirst
          ? <Button key="skip" variant="ghost" onClick={onClose}>Skip tour</Button>
          : <Button key="back" variant="ghost" onClick={() => goTo(index - 1)}>Back</Button>}
        <Button ref={nextButton} onClick={() => isLast ? onClose() : goTo(index + 1)}>
          {isFirst ? 'Start tour' : isLast ? 'Finish' : 'Next'}
        </Button>
      </div>
      <Button variant="ghost" size="icon-sm" aria-label="Close tutorial" className="absolute right-2 top-2" onClick={onClose}><X /></Button>
    </section>
  );
}
