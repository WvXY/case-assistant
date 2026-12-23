import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, ChevronUp, Loader2, ScanText, Sparkles } from 'lucide-react';
import { checkAiWritingApi, humanizeTextApi, type AiWritingReport } from '@/src/lib/gemini/aiWriting';
import { DEFAULT_MODEL } from '@/src/lib/models';

interface AiWritingCheckProps {
  /** The customer-facing text to scan (exclude internal notes). */
  text: string;
  /** Pause checking, e.g. while the draft is still streaming. */
  disabled?: boolean;
  model?: string;
  /** Called with the revised text after "Fix patterns". Omit to hide the button. */
  onApply?: (text: string) => void;
  className?: string;
}

const SEVERITY_STYLES: Record<string, string> = {
  high: 'bg-danger-soft text-danger',
  medium: 'bg-warn-soft text-warn',
  low: 'bg-zinc-200 text-foreground dark:bg-zinc-700 dark:text-white',
};

function scoreStyle(score: number): string {
  if (score >= 40) return 'bg-danger-soft text-danger';
  if (score >= 15) return 'bg-warn-soft text-warn';
  return 'bg-success-soft text-success';
}

/**
 * Scans a draft for AI writing patterns with the avoid-ai-writing detector
 * (deterministic, no model call) and offers a minimal-edit "Fix patterns" pass.
 */
export function AiWritingCheck({ text, disabled = false, model = DEFAULT_MODEL, onApply, className = '' }: AiWritingCheckProps) {
  const [report, setReport] = useState<AiWritingReport | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  // Latest props, so a slow fix never overwrites edits made while it was running.
  const latest = useRef({ text, disabled, onApply });
  latest.current = { text, disabled, onApply };

  useEffect(() => {
    if (disabled || !text.trim()) {
      abortRef.current?.abort();
      setIsChecking(false);
      if (!text.trim()) setReport(null);
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsChecking(true);
      try {
        setReport(await checkAiWritingApi(text, controller.signal));
      } catch (err: any) {
        if (err?.name !== 'AbortError') setReport(null);
      } finally {
        if (abortRef.current === controller) setIsChecking(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [text, disabled]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const handleFix = async () => {
    if (!onApply || isFixing) return;
    setIsFixing(true);
    try {
      const result = await humanizeTextApi(text, model);
      if (latest.current.text !== text || latest.current.disabled) {
        toast.info('The draft changed while fixing, so your version was kept. Run Fix patterns again if needed.');
        return;
      }
      latest.current.onApply?.(result.text);
      const { before, after } = result;
      if (!after.skipped && after.score >= before.score && after.issues.length >= before.issues.length) {
        toast.info('Draft revised, but the detector still flags the same number of patterns or more.');
      } else {
        toast.success(after.skipped ? 'Draft revised.' : `AI patterns reduced: score ${before.score} → ${after.score}.`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to remove AI patterns.');
    } finally {
      setIsFixing(false);
    }
  };

  if (!text.trim() || disabled) return null;
  // Too-short drafts aren't worth a status line; the English-only notice is.
  if (report?.skipped && !report.reason?.includes('English')) return null;

  const issues = report?.issues ?? [];

  return (
    <div className={`border border-border bg-background dark:bg-zinc-900 text-xs rounded-lg ${className}`}>
      <div className="flex items-center gap-2 px-2 py-1 min-w-0">
        <ScanText className="w-3.5 h-3.5 shrink-0 text-foreground" />
        <span className="font-semibold shrink-0 text-foreground">AI patterns</span>

        {isChecking && !report ? (
          <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
        ) : report?.skipped ? (
          <span className="text-muted-foreground truncate">{report.reason}</span>
        ) : report ? (
          <>
            <span
              className={`rounded-lg font-mono font-semibold px-1.5 border border-border shrink-0 ${scoreStyle(report.score)}`}
              title="avoid-ai-writing detector score (0 = clean, 100 = heavy AI patterns)"
            >
              {report.score}/100
            </span>
            <span className="text-muted-foreground truncate">{report.label}</span>
            {issues.length > 0 && (
              <button
                onClick={() => setExpanded((v) => !v)}
                className="flex items-center gap-0.5 font-medium text-foreground hover:underline shrink-0 cursor-pointer"
                aria-expanded={expanded}
              >
                {issues.length} flag{issues.length === 1 ? '' : 's'}
                {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
            {isChecking && <Loader2 className="w-3 h-3 animate-spin text-zinc-400 shrink-0" />}
          </>
        ) : null}

        {onApply && report && !report.skipped && issues.length > 0 && (
          <button
            onClick={handleFix}
            disabled={isFixing}
            className="ml-auto h-7 px-2 text-[12px] font-medium border border-border bg-white dark:bg-zinc-800 text-foreground hover:bg-accent shrink-0 rounded-lg shadow-xs flex items-center gap-1 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            title="Rewrite only the flagged sentences to remove AI writing patterns"
          >
            {isFixing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            <span>{isFixing ? 'Fixing…' : 'Fix patterns'}</span>
          </button>
        )}
      </div>

      {expanded && issues.length > 0 && (
        <ul className="border-t border-border px-2 py-1.5 space-y-1 max-h-40 overflow-y-auto">
          {issues.map((issue, i) => (
            <li key={`${issue.type}-${i}`} className="flex items-start gap-1.5 min-w-0">
              <span className={`rounded-md text-[12px] font-semibold px-1 border border-border shrink-0 ${SEVERITY_STYLES[issue.severity]}`}>
                {issue.severity}
              </span>
              <span className="min-w-0 text-foreground dark:text-zinc-100">
                <span className="font-mono">“{issue.text}”</span>
                <span className="text-muted-foreground"> · {issue.type.replace(/-/g, ' ')}</span>
                {issue.suggestion && <span className="text-muted-foreground"> → {issue.suggestion}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
