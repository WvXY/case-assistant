/**
 * Client-side branding. Configure via Vite env vars in `.env`:
 *   VITE_SUPPORT_TEAM_NAME="Acme Support"
 *   VITE_SUPPORT_ESCALATION_TIMEZONE="UTC"
 */
const env = ((import.meta as any).env || {}) as Record<string, string | undefined>;

export const TEAM_NAME = env.VITE_SUPPORT_TEAM_NAME?.trim() || 'Customer Support';

/** Timezone that timestamps are converted to when filling escalation templates. */
export const ESCALATION_TIMEZONE = env.VITE_SUPPORT_ESCALATION_TIMEZONE?.trim() || 'UTC';
