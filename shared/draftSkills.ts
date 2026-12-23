export interface SkillRule {
  name: string;
  instructions: string;
}

export interface SkillAuditRequest extends SkillRule {
  draftText: string;
  model?: string;
}

export interface SkillFinding {
  severity: 'high' | 'medium' | 'low';
  excerpt: string;
  issue: string;
  replacement: string;
}

export interface SkillAudit {
  score: number;
  summary: string;
  findings: SkillFinding[];
  suggestions: string[];
}

export const MAX_DRAFT_LENGTH = 60_000;
export const MAX_RULE_LENGTH = 1500;

export function ruleError(value: Partial<SkillRule>): string | undefined {
  if (typeof value.name !== 'string' || value.name.trim().length < 3 || value.name.length > 60 || /[\r\n]/.test(value.name)) {
    return 'Use a name between 3 and 60 characters on one line.';
  }
  if (typeof value.instructions !== 'string' || value.instructions.trim().length < 12 || value.instructions.length > MAX_RULE_LENGTH) {
    return `Describe what to check in 12–${MAX_RULE_LENGTH} characters.`;
  }
}

export function auditRequestError(value: Partial<SkillAuditRequest> | null): string | undefined {
  if (typeof value?.draftText !== 'string' || !value.draftText.trim() || value.draftText.length > MAX_DRAFT_LENGTH) {
    return `Provide a draft of up to ${MAX_DRAFT_LENGTH} characters.`;
  }
  if (value.model !== undefined && (typeof value.model !== 'string' || !/^[\w.-]{1,100}$/.test(value.model))) {
    return 'Invalid model name.';
  }
  return ruleError(value);
}

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';

/** Reject invalid reports instead of treating a model or parsing failure as a passing check. */
export function parseSkillAudit(value: unknown): SkillAudit | undefined {
  if (!value || typeof value !== 'object') return;
  const { score, summary, findings, suggestions } = value as Partial<SkillAudit>;
  if (typeof score !== 'number' || !Number.isFinite(score) || !text(summary) || !Array.isArray(findings) || !Array.isArray(suggestions)) return;
  const issues: SkillFinding[] = [];
  for (const item of findings.slice(0, 5)) {
    if (!text(item?.issue)) return;
    const severity = text(item.severity).toLowerCase();
    issues.push({
      severity: severity === 'high' || severity === 'low' ? severity : 'medium',
      issue: text(item.issue).slice(0, 800),
      // Never truncate a quote or replacement that can be applied directly to a draft.
      excerpt: text(item.excerpt).length <= 1000 ? text(item.excerpt) : '',
      replacement: text(item.replacement).length <= 1000 ? text(item.replacement) : '',
    });
  }
  return {
    score: Math.round(Math.min(100, Math.max(0, score))),
    summary: text(summary).slice(0, 1000),
    findings: issues,
    suggestions: [...new Set(suggestions.map(text).filter((s) => s && s.length <= 500))].slice(0, 5),
  };
}
