/**
 * Templates for the Escalation module, saved in this browser. The built-in
 * templates are the defaults: users can edit, remove, or reset them, and add
 * their own. The AI fills the selected template from raw notes.
 */
export interface EscalationTemplate {
  id: string;
  name: string;
  body: string;
  /** Marks entries of BUILT_IN_TEMPLATES (the defaults); never saved. */
  builtIn?: boolean;
}

const STORAGE_KEY = 'escalation_templates';
const SELECTED_KEY = 'escalation_selected_template';
const LEGACY_CONSULT_TEMPLATE_KEY = 'tsr_consult_template';

/** Default template of the old Consult module; an unchanged copy isn't migrated. */
const LEGACY_DEFAULT_CONSULT = `Title: 
==== Background History ===

- Business impact: 
- Product: 
- Account / Resource ID: 
- Issue timestamp: 
- Issue summary: 

==== Investigation Details ====

- Observations based on research: 
- Relevant logs/errors/screenshots: 
- Looked at both internal playbooks & public docs to find relevant information?:
  a) Internal playbooks referred: 
  b) Public / vendor docs referred: 
- Debugging tree used: 
- Any existing or previous incidents / cases / bugs reporting similar issues: 
- Have we reproduced this issue in lab environment?
  a) If not, what is the reason?: 
  b) If yes, steps to reproduce the issue: 
- Diagnostic / AI tooling used? Yes/No
  a) Details (were results helpful or no, do you need help understanding it, etc.): 
- Current hypothesis for issue:`;

const TECHNICAL_CONSULT = `Title: 
==== Background ====

- Business impact: 
- Product: 
- Account / Resource ID: 
- Issue timestamp: 
- Issue summary: 

==== Investigation ====

- Observations based on research: 
- Relevant logs / errors / screenshots: 
- Internal playbooks referred: 
- Public / vendor docs referred: 
- Debugging steps taken: 
- Existing or previous incidents / cases / bugs with similar issues: 
- Reproduced in a test environment? Yes/No
  a) If not, why: 
  b) If yes, steps to reproduce: 
- Current hypothesis: 
- Question for the expert / team: `;

const BUG_REPORT = `Title: 
Product / Component: 
Version / Environment: 
Account / Resource ID: 
Severity / Business impact: 
First seen: 

Summary:

Steps to reproduce:
1. 

Expected result:

Actual result:

Error messages / logs:

Workaround:

Related links (docs, tickets, bugs):`;

const INCIDENT_ESCALATION = `Title: 
Severity: 
Customer / Account: 
Product: 
Start time: 
Current status: 

Customer impact:

Timeline:
- 

Actions taken so far:
- 

What we need from the escalation team:

Next update due:`;

export const BUILT_IN_TEMPLATES: EscalationTemplate[] = [
  { id: 'builtin-consult', name: 'Technical Consult', body: TECHNICAL_CONSULT, builtIn: true },
  { id: 'builtin-bug', name: 'Bug Report', body: BUG_REPORT, builtIn: true },
  { id: 'builtin-incident', name: 'Incident Escalation', body: INCIDENT_ESCALATION, builtIn: true },
];

export const newTemplateId = () => `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const ALL_TEMPLATES_KEY = 'escalation_templates_v2';
const CHANGE_EVENT = 'escalation-templates-changed';

/** The built-in template a template started from, if any. */
export function defaultTemplateFor(t: Pick<EscalationTemplate, 'id'>): EscalationTemplate | undefined {
  return BUILT_IN_TEMPLATES.find((d) => d.id === t.id);
}

/** True when a template started from a built-in and has been edited since. */
export function isModifiedDefault(t: EscalationTemplate): boolean {
  const d = defaultTemplateFor(t);
  return !!d && (d.name !== t.name || d.body !== t.body);
}

const fromDefaults = () => BUILT_IN_TEMPLATES.map(({ builtIn, ...t }) => ({ ...t }));

/**
 * All templates the user has, in order. The built-ins are the starting set and
 * can be edited, reset, or removed like any other template.
 */
export function loadTemplates(): EscalationTemplate[] {
  try {
    const raw = localStorage.getItem(ALL_TEMPLATES_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        const valid = list.filter((t) => t && t.id && typeof t.name === 'string' && typeof t.body === 'string');
        if (valid.length) return valid.map(({ builtIn, ...t }) => t);
      }
    }
    // First run on this version: defaults followed by any templates saved by the older version.
    const migrated = [...fromDefaults(), ...loadUserTemplates()];
    localStorage.setItem(ALL_TEMPLATES_KEY, JSON.stringify(migrated));
    return migrated;
  } catch (_) {
    return fromDefaults();
  }
}

export function saveTemplates(templates: EscalationTemplate[]) {
  try {
    localStorage.setItem(ALL_TEMPLATES_KEY, JSON.stringify(templates.map(({ builtIn, ...t }) => t)));
  } catch (_) {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function onTemplatesChange(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}

/** Puts back any default template that was removed and resets edited ones; keeps the user's own templates. */
export function restoreDefaultTemplates(templates: EscalationTemplate[]): EscalationTemplate[] {
  const own = templates.filter((t) => !defaultTemplateFor(t));
  return [...fromDefaults(), ...own];
}

/** Templates saved by the older version (built-ins were read-only then). Migrates the old Consult module's template once. */
function loadUserTemplates(): EscalationTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list.filter((t) => t && t.id && typeof t.body === 'string') : [];
    }
    const legacy = localStorage.getItem(LEGACY_CONSULT_TEMPLATE_KEY);
    localStorage.removeItem(LEGACY_CONSULT_TEMPLATE_KEY);
    return legacy && legacy.trim() && legacy.trim() !== LEGACY_DEFAULT_CONSULT.trim()
      ? [{ id: newTemplateId(), name: 'My Consult Template', body: legacy }]
      : [];
  } catch (_) {
    return [];
  }
}

export function loadSelectedTemplateId(): string {
  try {
    return localStorage.getItem(SELECTED_KEY) || BUILT_IN_TEMPLATES[0].id;
  } catch (_) {
    return BUILT_IN_TEMPLATES[0].id;
  }
}

export function saveSelectedTemplateId(id: string) {
  try {
    localStorage.setItem(SELECTED_KEY, id);
  } catch (_) {}
}
