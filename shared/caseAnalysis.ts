import { parseISO } from 'date-fns';

export const MAX_CASE_NOTES = 100_000;
export const MAX_CASE_QUESTION = 500;
export const CASE_ROLES = ['Context', 'Cause', 'Symptom', 'Impact', 'Investigation', 'Resolution'] as const;
export const CASE_STATUSES = ['Observed', 'Suspected', 'Blocked', 'Resolved', 'Unverified'] as const;

export interface CaseAnalysisRequest {
  rawCaseNotes: string;
  focusQuestion?: string;
  model?: string;
}

export interface CaseNode {
  id: string;
  label: string;
  role: typeof CASE_ROLES[number];
  status: typeof CASE_STATUSES[number];
  detail: string;
  evidence: string;
}

export interface CaseEdge {
  source: string;
  target: string;
  relation: string;
}

export interface CaseAnalysis {
  title: string;
  summary: string;
  impact: string;
  stage: string;
  nodes: CaseNode[];
  edges: CaseEdge[];
  timeline: { originalTime: string; timestamp: string; event: string; nodeId: string }[];
  blockers: string[];
  nextSteps: { action: string; owner: string; nodeId: string }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function rows(value: unknown, limit: number) {
  return Array.isArray(value) ? value.slice(0, limit).filter(isRecord) : [];
}

function text(value: unknown, limit = 500): string {
  return typeof value === 'string' && value.length <= limit ? value.trim() : '';
}

// Never let a browser's own timezone or today's date fill in missing information.
function instant(value: unknown): string {
  const iso = text(value, 40);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(iso)) return '';
  const date = parseISO(iso);
  return Number.isFinite(date.getTime()) ? date.toISOString() : '';
}

/** Validate both model output and restored sessions against the actual case notes. */
export function parseCaseAnalysis(value: unknown, notes: string): CaseAnalysis | null {
  if (!isRecord(value)) return null;
  const title = text(value.title, 180);
  const summary = text(value.summary, 2000);
  if (!title || !summary) return null;

  const sourceText = notes.replace(/\s+/g, ' ');
  const ids = new Set<string>();
  const nodes: CaseNode[] = [];
  for (const row of rows(value.nodes, 16)) {
    const id = text(row.id, 64);
    const label = text(row.label, 120);
    const detail = text(row.detail, 1000);
    const evidence = text(row.evidence, 600).replace(/\s+/g, ' ');
    if (!id || ids.has(id) || !label || !detail || !evidence || !sourceText.includes(evidence)) continue;
    ids.add(id);
    nodes.push({
      id, label, detail, evidence,
      role: CASE_ROLES.find(role => role === row.role) ?? 'Context',
      status: CASE_STATUSES.find(status => status === row.status) ?? 'Unverified',
    });
  }
  if (!nodes.length) return null;

  const edges: CaseEdge[] = [];
  for (const row of rows(value.edges, 40)) {
    const source = text(row.source, 64);
    const target = text(row.target, 64);
    const relation = text(row.relation, 200);
    if (!ids.has(source) || !ids.has(target) || source === target || !relation) continue;
    if (!edges.some(edge => edge.source === source && edge.target === target)) {
      edges.push({ source, target, relation });
    }
  }

  const timeline = rows(value.timeline, 50).map(row => {
    const originalTime = text(row.originalTime, 120).replace(/\s+/g, ' ');
    const timeFound = originalTime && sourceText.includes(originalTime);
    return {
      originalTime: timeFound ? originalTime : '',
      timestamp: timeFound ? instant(row.timestamp) : '',
      event: text(row.event), nodeId: text(row.nodeId, 64),
    };
  }).filter(item => item.event && ids.has(item.nodeId));
  // Canonical UTC strings sort chronologically. Undated events keep their narrative order at the end.
  timeline.sort((a, b) => a.timestamp && b.timestamp
    ? a.timestamp.localeCompare(b.timestamp) : Number(!!b.timestamp) - Number(!!a.timestamp));

  const nextSteps = rows(value.nextSteps, 10).map(row => ({
    action: text(row.action), owner: text(row.owner, 80), nodeId: text(row.nodeId, 64),
  })).filter(step => step.action && ids.has(step.nodeId));
  const blockers = Array.isArray(value.blockers) ? value.blockers.slice(0, 10).map(item => text(item)).filter(Boolean) : [];
  return { title, summary, impact: text(value.impact), stage: text(value.stage), nodes, edges, timeline, blockers, nextSteps };
}
