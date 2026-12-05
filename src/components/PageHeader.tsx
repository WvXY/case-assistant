import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description: string;
  /** Buttons and controls shown on the right. */
  children?: ReactNode;
}

/** Title row shared by every tool. In the compact layout the title and description share one line. */
export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="shrink-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-3 in-data-[layout-mode=compact]:pb-2">
      <div className="min-w-0 in-data-[layout-mode=compact]:flex in-data-[layout-mode=compact]:flex-[1_1_16rem] in-data-[layout-mode=compact]:items-baseline in-data-[layout-mode=compact]:gap-2.5">
        <h1 className="text-lg font-semibold tracking-tight text-foreground in-data-[layout-mode=compact]:text-base in-data-[layout-mode=compact]:shrink-0">{title}</h1>
        <p className="text-sm text-muted-foreground in-data-[layout-mode=compact]:truncate in-data-[layout-mode=compact]:text-[13px]" title={description}>{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
