/**
 * Branding / organization settings used across all AI prompts.
 *
 * The environment variables set the defaults. Each user can override the team
 * name in Settings → Customize; the browser sends it with every request and
 * `teamName()` returns it for the duration of that request. Products are
 * configured per user the same way (see server/productContext.ts).
 */
import { AsyncLocalStorage } from "node:async_hooks";

/** The Vite settings belong to the developer's workspace, not a production deployment. */
export function brandingDefaults(env: NodeJS.ProcessEnv) {
  const local = env.NODE_ENV !== 'production';
  return {
    team: env.SUPPORT_TEAM_NAME?.trim() || (local && env.VITE_SUPPORT_TEAM_NAME?.trim()) || 'Customer Support',
    timezone: env.SUPPORT_ESCALATION_TIMEZONE?.trim() || (local && env.VITE_SUPPORT_ESCALATION_TIMEZONE?.trim()) || 'UTC',
  };
}

export const { team: DEFAULT_TEAM_NAME, timezone: ESCALATION_TIMEZONE } = brandingDefaults(process.env);

/** Request header carrying the team name from Settings (base64 UTF-8). */
export const TEAM_HEADER = "x-support-team";

const requestBranding = new AsyncLocalStorage<{ teamName: string }>();

/** Team name for the current request: the user's setting, else the default. */
export function teamName(): string {
  return requestBranding.getStore()?.teamName || DEFAULT_TEAM_NAME;
}

/** Decodes and sanitizes the team header. Returns "" when absent or malformed. */
export function readTeamName(req: { get(name: string): string | undefined }): string {
  const raw = req.get(TEAM_HEADER);
  if (!raw || raw.length > 1000) return "";
  try {
    return Buffer.from(raw, "base64").toString("utf8").replace(/[\r\n\t]+/g, " ").replace(/["`$\\]/g, "").trim().slice(0, 120);
  } catch (_) {
    return "";
  }
}

/** Express middleware: runs the rest of the request with the user's team name in scope. */
export function brandingMiddleware(req: any, _res: any, next: () => void) {
  requestBranding.run({ teamName: readTeamName(req) }, next);
}
