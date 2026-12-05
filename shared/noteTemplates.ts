/**
 * Formats of the internal notes the AI writes alongside customer emails.
 * The marker line (e.g. "+++INT+++") is fixed so the app can split the note
 * from the email; the user can change everything below it in Settings.
 */

export const INTERNAL_NOTE_MARKER = '+++INT+++';
export const CLOSING_NOTE_MARKER = '___Closing Note___';

/** Quick Email internal note, written after the reply. */
export const DEFAULT_INTERNAL_NOTE_TEMPLATE = `TL;DR <concise 1-sentence summary of the issue/request in English>
Work Done: <summary of investigation, work performed, or technical findings in English>
Next Step: <next actions, pending customer steps, or follow-up plan in English>`;

/** Closing Case internal closing note. */
export const DEFAULT_CLOSING_NOTE_TEMPLATE = `Ticket Summary: <Summary of the case reported by the customer (required, concise)>

Impacted Service: <Service or product impacted by this issue, as named in the case>

Issue Solved?: <Was the customer's issue solved yes/no? (e.g. Yes / No - Closed due to customer inactivity)>

Work Performed: <Work engineer have performed so far, bulleted, concise technical summary (required)>

Next Steps: <Steps needs to be taken if customer responds back (e.g. Reopen case within 15 days, verify latest logs)>

Documentation: <Documentation, official guides, or Playbook followed or updated by the engineer, with URLs if applicable>

Bug Status: <Status of the bug, e.g. Not a product bug / Known issue / N/A>

Support Effort Score (5 for effortless): <How easy was it for you to resolve the customer's issue? (e.g. 4/5 or 5/5)>

Support Effort Comments: <What made this case effortless or effortful>`;

const MAX_TEMPLATE_LENGTH = 4000;

/**
 * The user's template, cleaned for a prompt: marker lines and the
 * fences the prompt uses are removed, length is capped, and an empty
 * value falls back to the default.
 */
export function resolveNoteTemplate(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => {
      const t = line.trim();
      return t !== INTERNAL_NOTE_MARKER && t !== CLOSING_NOTE_MARKER && t !== '===INTERNAL NOTE===';
    })
    .join('\n')
    .replace(/"""/g, "''")
    .slice(0, MAX_TEMPLATE_LENGTH)
    .trim();
  return cleaned || fallback;
}
