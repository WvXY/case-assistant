import AIDetector from "avoid-ai-writing-detector";

/**
 * Deterministic AI-writing pattern check, backed by the MIT-licensed
 * avoid-ai-writing detector (https://github.com/conorbronsdon/avoid-ai-writing).
 * No model call: pure pattern + stylometric analysis.
 */

export interface AiWritingIssue {
  type: string;
  text: string;
  severity: "high" | "medium" | "low";
  suggestion?: string;
}

export interface AiWritingReport {
  /** True when the text is outside the detector's calibration (non-English or too short). */
  skipped: boolean;
  reason?: string;
  score: number;
  label: string;
  issues: AiWritingIssue[];
}

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

/** The detector is calibrated for English only; CJK-heavy text would score meaninglessly. */
function isMostlyEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu) || [];
  if (letters.length === 0) return false;
  const latin = letters.filter((ch) => /[A-Za-zÀ-ɏ]/.test(ch)).length;
  return latin / letters.length >= 0.8;
}

export function analyzeAiWriting(text: string): AiWritingReport {
  const trimmed = (text || "").trim();
  if (!isMostlyEnglish(trimmed)) {
    return { skipped: true, reason: "AI-pattern check supports English only.", score: 0, label: "", issues: [] };
  }
  if (trimmed.split(/\s+/).length < 15) {
    return { skipped: true, reason: "Text is too short to score.", score: 0, label: "", issues: [] };
  }

  // Support emails are technical and go out as plain text with literal newlines.
  const result = AIDetector.analyzeText(trimmed, { contextMode: "technical" });

  // The detector can report overlapping hits ("delve" and "delve into"); keep the longest.
  const seen = new Map<string, AiWritingIssue>();
  for (const raw of result.issues || []) {
    const severity = (["high", "medium", "low"].includes(raw.severity) ? raw.severity : "low") as AiWritingIssue["severity"];
    const issue: AiWritingIssue = { type: raw.type, text: raw.text, severity, ...(raw.suggestion ? { suggestion: raw.suggestion } : {}) };
    const key = `${raw.type}:${raw.text.toLowerCase()}`;
    if (!seen.has(key)) seen.set(key, issue);
  }
  const issues = [...seen.values()]
    .filter((issue, _i, all) =>
      !all.some((other) => other !== issue && other.type === issue.type && other.text.length > issue.text.length && other.text.toLowerCase().includes(issue.text.toLowerCase()))
    )
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return { skipped: false, score: result.score, label: result.label, issues };
}

/** Formats flagged issues as a bullet list for a revision prompt. */
export function formatIssuesForPrompt(issues: AiWritingIssue[]): string {
  return issues
    .map((i) => `- [${i.severity}] ${i.type}: "${i.text}"${i.suggestion ? ` (consider: ${i.suggestion})` : ""}`)
    .join("\n");
}
