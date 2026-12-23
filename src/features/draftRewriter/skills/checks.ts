import type { SkillAudit, SkillFinding } from '@/shared/draftSkills';
import type { DraftAnalysisResult, FactCheckResult } from '@/src/lib/gemini';

export type CheckResult = { status: 'customer'; review: DraftAnalysisResult } | { status: 'audit'; report: SkillAudit };
export type CheckState = CheckResult | { status: 'running' | 'failed' };

/** Each check owns its lifetime. Editing the draft invalidates all jobs; a retry replaces just one. */
export function createCheckRunner(publish: (id: string, state: CheckState) => void) {
  const active = new Map<string, AbortController>();
  function cancel(id: string) {
    active.get(id)?.abort();
    active.delete(id);
  }
  async function run(id: string, check: (signal: AbortSignal) => Promise<CheckResult>) {
    cancel(id);
    const controller = new AbortController();
    active.set(id, controller);
    publish(id, { status: 'running' });
    try {
      const result = await check(controller.signal);
      if (!controller.signal.aborted) publish(id, result);
    } catch {
      if (!controller.signal.aborted) publish(id, { status: 'failed' });
    } finally {
      if (active.get(id) === controller) active.delete(id);
    }
  }
  return { run, cancel, cancelAll: () => active.forEach((_, id) => cancel(id)) };
}

export function factReport(result: FactCheckResult): SkillAudit {
  const findings = result.sentences
    .filter((s) => s.isMeaningful && s.status !== 'VERIFIED' && s.status !== 'CONVERSATIONAL')
    .map((s): SkillFinding => ({
      severity: s.status === 'INACCURATE' ? 'high' : 'medium',
      excerpt: s.originalSentence,
      issue: `${s.status === 'UNVERIFIED' ? 'Unverified' : s.status === 'INACCURATE' ? 'Inaccurate' : 'Needs context'}: ${s.explanation}`,
      replacement: s.status === 'UNVERIFIED' || s.suggestedRevision === s.originalSentence ? '' : s.suggestedRevision,
    }));
  return { score: result.overallScore, summary: result.summary, findings, suggestions: [] };
}

/** Only offer one-click edits when the quoted text identifies exactly one location. */
export function applyFinding(draft: string, { excerpt, replacement }: SkillFinding): string | undefined {
  if (!excerpt || !replacement || excerpt === replacement) return;
  const index = draft.indexOf(excerpt);
  if (index < 0 || index !== draft.lastIndexOf(excerpt)) return;
  return draft.slice(0, index) + replacement + draft.slice(index + excerpt.length);
}
