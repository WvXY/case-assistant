import { CASE_LANGUAGES, type CaseLanguage } from './caseLanguage';

export const EMAIL_STAGES = ['INITIAL', 'UPDATE', 'CLOSE'] as const;
export type EmailStage = typeof EMAIL_STAGES[number];
export interface EmailTemplate {
  id: string;
  title: string;
  language: CaseLanguage;
  stage: EmailStage;
  body: string;
}

export interface TemplateSuggestion extends Pick<EmailTemplate, 'id' | 'title' | 'body'> {
  summary: string;
}

export const TEMPLATE_LIMITS = { title: 120, body: 8000, feedback: 1000, batch: 8 } as const;

// Plain-text fields: {{Customer name}}, {Customer name} or <Customer name>.
const name = String.raw`[\p{L}\p{N}][\p{L}\p{M}\p{N}_ .-]{0,59}`;
export const EMAIL_FIELD = new RegExp(String.raw`\{\{ *${name}\}\}|\{ *${name}\}|< *${name}>`, 'gu');

const validText = (value: unknown, limit: number): value is string =>
  typeof value === 'string' && value.length <= limit && !!value.trim();

/** Validate persisted or submitted templates and discard any unrelated fields. */
export function parseEmailTemplates(value: unknown): EmailTemplate[] | null {
  if (!Array.isArray(value)) return null;
  const templates: EmailTemplate[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const { id, title, body, language, stage } = item;
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(id) || ids.has(id) ||
        !CASE_LANGUAGES.includes(language) || !EMAIL_STAGES.includes(stage) ||
        !validText(title, TEMPLATE_LIMITS.title) || !validText(body, TEMPLATE_LIMITS.body)) return null;
    ids.add(id);
    templates.push({ id, title: title.trim(), body: body.trim(), language, stage });
  }
  return templates;
}

const fields = (text: string) => (text.match(EMAIL_FIELD) ?? []).sort().join('\n');

/** Never accept changed field names/counts, foreign IDs, or partial batches. */
export function parseTemplateSuggestions(value: unknown, originals: EmailTemplate[]): TemplateSuggestion[] | null {
  if (!Array.isArray(value) || value.length !== originals.length) return null;
  const remaining = new Map(originals.map(t => [t.id, t]));
  const suggestions: TemplateSuggestion[] = [];
  for (const item of value) {
    const original = remaining.get(item?.id);
    if (!original || !validText(item.title, TEMPLATE_LIMITS.title) || !validText(item.body, TEMPLATE_LIMITS.body) ||
        !validText(item.summary, TEMPLATE_LIMITS.feedback) || fields(original.body) !== fields(item.body)) return null;
    remaining.delete(original.id);
    suggestions.push({ id: original.id, title: item.title.trim(), body: item.body.trim(), summary: item.summary.trim() });
  }
  return suggestions;
}
