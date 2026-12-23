/**
 * Local development defaults only. Release bundles use generic branding.
 *   VITE_SUPPORT_TEAM_NAME="Acme Support"
 *   VITE_SUPPORT_ESCALATION_TIMEZONE="UTC"
 */
const env = (import.meta as ImportMeta & { env?: {
  VITE_SUPPORT_TEAM_NAME?: string;
  VITE_SUPPORT_ESCALATION_TIMEZONE?: string;
} }).env;

export const TEAM_NAME = env?.VITE_SUPPORT_TEAM_NAME?.trim() || 'Customer Support';

/** Timezone that timestamps are converted to when filling escalation templates. */
export const ESCALATION_TIMEZONE = env?.VITE_SUPPORT_ESCALATION_TIMEZONE?.trim() || 'UTC';
