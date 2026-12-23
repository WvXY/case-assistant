import type { SkillAudit } from '@/shared/draftSkills';
import { Button } from '@/src/components/ui/button';
import { applyFinding } from './checks';

interface SkillReportProps {
  report: SkillAudit;
  draftText: string;
  onApply: (text: string) => void;
  onAddNote: (note: string) => void;
}

export function SkillReport({ report, draftText, onApply, onAddNote }: SkillReportProps) {
  return (
    <details open className="pt-1 text-xs leading-relaxed [overflow-wrap:anywhere]">
      <summary className="cursor-pointer font-medium text-brand">{report.score}/100 · {report.findings.length} {report.findings.length === 1 ? 'finding' : 'findings'}</summary>
      <p className="pt-2">{report.summary}</p>
      {report.findings.map((finding, i) => {
        const revised = applyFinding(draftText, finding);
        const note = [finding.excerpt && `“${finding.excerpt}”`, finding.issue, finding.replacement && `Consider: ${finding.replacement}`].filter(Boolean).join(' ');
        return (
          <section key={i} className="mt-2 space-y-1.5 rounded-lg bg-muted/60 p-2">
            <p><strong className={finding.severity === 'high' ? 'text-danger' : 'text-muted-foreground'}>{finding.severity.toUpperCase()} · </strong>{finding.issue}</p>
            {finding.excerpt && <blockquote className="border-l-2 border-border pl-2 text-muted-foreground">{finding.excerpt}</blockquote>}
            {finding.replacement && <p><strong>Instead: </strong>{finding.replacement}</p>}
            <div className="flex flex-wrap gap-1">
              {revised !== undefined && <Button size="xs" variant="outline" title="Update your draft and clear previous results" onClick={() => onApply(revised)}>Replace in draft</Button>}
              <Button size="xs" variant="ghost" onClick={() => onAddNote(note)}>Add to notes</Button>
            </div>
          </section>
        );
      })}
      {report.suggestions.map((suggestion) => (
        <div key={suggestion} className="mt-2 flex flex-wrap items-start justify-between gap-1">
          <p className="flex-[1_1_9rem]">{suggestion}</p>
          <Button size="xs" variant="outline" onClick={() => onAddNote(suggestion)}>Add to notes</Button>
        </div>
      ))}
    </details>
  );
}
