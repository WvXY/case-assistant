import { EMAIL_FIELD, parseEmailTemplates, type EmailTemplate, type TemplateSuggestion } from '@/shared/emailTemplates';
import { teamNameOf } from '@/src/lib/customization';
import type { UserSettings } from '@/src/types';
import { EMAIL_STARTERS } from './starters';

export const EMAIL_TEMPLATES_KEY = 'case_assistant_email_templates';

export function loadTemplates(): EmailTemplate[] {
  try {
    const saved = localStorage.getItem(EMAIL_TEMPLATES_KEY);
    if (saved !== null) return parseEmailTemplates(JSON.parse(saved)) ?? EMAIL_STARTERS;
  } catch {
    // Storage may be unavailable. Don't overwrite the library on mount.
  }
  return EMAIL_STARTERS;
}

export function restoreStarters(templates: EmailTemplate[]) {
  const ids = new Set(EMAIL_STARTERS.map(t => t.id));
  return [...templates.filter(t => !ids.has(t.id)), ...EMAIL_STARTERS];
}

export function applySuggestions(templates: EmailTemplate[], approved: TemplateSuggestion[]) {
  return templates.map(template => {
    const change = approved.find(s => s.id === template.id);
    return change ? { ...template, title: change.title, body: change.body } : template;
  });
}

const signoffs = { EN: 'Best regards,', JP: 'どうぞよろしくお願いいたします。', KR: '감사합니다.', SC: '祝好，', TC: '祝順心，' };

/** One pass only: user values are literal text, not more placeholders or replacement patterns. */
export function fillEmail(template: EmailTemplate, settings: UserSettings, values: ReadonlyMap<string, string>) {
  const { language } = template;
  const team = teamNameOf(settings);
  const agent = settings.names?.[language]?.trim() || settings.names?.EN?.trim() || team;
  const signature = [signoffs[language], agent, agent.toLowerCase() === team.toLowerCase() ? '' : team].filter(Boolean).join('\n');
  const fields = new Set<string>();
  const body = template.body.replace(EMAIL_FIELD, token => {
    const field = token.replace(/[{}<>]/g, '').trim();
    switch (field.toLowerCase()) {
      case 'signature': return signature;
      case 'agent': return agent;
      case 'team': return team;
      default:
        fields.add(field);
        return values.get(field)?.trim() || token;
    }
  });
  return { body, fields: [...fields] };
}
