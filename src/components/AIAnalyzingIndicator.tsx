import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface AIAnalyzingIndicatorProps {
  title: string;
  subtitle: string;
}

/** Widths of the placeholder lines, drawn one after another like text being written. */
const LINES = ['w-[38%]', 'w-full', 'w-[92%]', 'w-[70%]', 'w-full', 'w-[56%]'];
const STAGGER_S = 0.32;

/** Status shown in a result panel while the AI is working. */
export function AIAnalyzingIndicator({ title, subtitle }: AIAnalyzingIndicatorProps) {
  const seconds = useElapsedSeconds();

  return (
    <div role="status" aria-live="polite" className="flex-1 w-full h-full min-h-48 flex flex-col items-center justify-center text-center p-6 animate-fade-scale">
      <div aria-hidden className="relative w-full max-w-64 rounded-lg border border-border bg-card p-4 shadow-sm overflow-hidden">
        <div className="absolute -top-px -right-px size-8 grid place-items-center rounded-bl-lg rounded-tr-lg bg-brand-soft">
          <Sparkles className="size-3.5 text-brand ai-sparkle" />
        </div>
        <div className="space-y-2.5">
          {LINES.map((width, i) => (
            <div key={i} className={`${width} ${i === 0 ? 'mb-4' : ''} h-2 rounded-full bg-muted overflow-hidden`}>
              <div
                className="ai-write-line h-full rounded-full"
                style={{ animationDelay: `${i * STAGGER_S}s` }}
              />
            </div>
          ))}
        </div>
      </div>

      <p className="mt-5 text-sm font-medium text-foreground">
        {title}
        <span aria-hidden className="ai-dots" />
      </p>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm">{subtitle}</p>
      <p aria-hidden className={`mt-2 text-xs tabular-nums text-muted-foreground/70 transition-opacity duration-500 ${seconds >= 3 ? 'opacity-100' : 'opacity-0'}`}>
        {seconds}s
      </p>
    </div>
  );
}

/** Seconds since mount, so long requests visibly keep moving. */
function useElapsedSeconds() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return seconds;
}

/** Inline three-dot "typing" indicator for chat bubbles and other compact spots. */
export function TypingDots({ label = 'Writing' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <span aria-hidden className="inline-flex items-center gap-1">
        {[0, 1, 2].map(i => (
          <span key={i} className="ai-typing-dot size-1.5 rounded-full bg-current" style={{ animationDelay: `${i * 0.16}s` }} />
        ))}
      </span>
      {label}
    </span>
  );
}
