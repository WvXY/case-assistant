import { AlertTriangle, CheckCircle2, HelpCircle, XCircle, type LucideIcon } from 'lucide-react';
import type { FactCheckStatus } from '@/src/lib/gemini';

const STYLES: Record<Exclude<FactCheckStatus, 'CONVERSATIONAL'>, { label: string; Icon: LucideIcon; className: string }> = {
  VERIFIED: { label: 'Verified', Icon: CheckCircle2, className: 'bg-success-soft text-success' },
  NEEDS_NUANCE: { label: 'Needs a caveat', Icon: AlertTriangle, className: 'bg-warn-soft text-warn' },
  INACCURATE: { label: 'Contradicts docs', Icon: XCircle, className: 'bg-danger-soft text-danger' },
  UNVERIFIED: { label: 'No source found', Icon: HelpCircle, className: 'bg-secondary text-foreground' },
};

/** Pill for a sentence's audit status. */
export function StatusBadge({ status, isMeaningful }: { status: FactCheckStatus; isMeaningful: boolean }) {
  const pill = 'rounded-md inline-flex items-center gap-1 px-2 py-0.5 text-[12px] font-medium';
  if (!isMeaningful || status === 'CONVERSATIONAL') {
    return <span className={`${pill} bg-secondary text-muted-foreground`}>No claim</span>;
  }
  const { label, Icon, className } = STYLES[status] ?? STYLES.INACCURATE;
  return (
    <span className={`${pill} ${className}`}>
      <Icon className="size-3" /> {label}
    </span>
  );
}
