import type { ReactNode } from 'react';
import { cn } from '@/src/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  'aria-label': string;
  className?: string;
}

/** One-of-many switch used for tabs and view modes. */
export function Segmented<T extends string>({ options, value, onChange, className, ...aria }: SegmentedProps<T>) {
  return (
    <div role="group" {...aria} className={cn('flex max-w-full overflow-x-auto no-scrollbar rounded-lg bg-secondary p-0.5', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          title={option.title}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-7 px-2.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
            option.value === value ? 'bg-card text-foreground shadow-sm dark:bg-white/15' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
