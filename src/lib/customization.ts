/**
 * User customization of the app: team name, escalation timezone, and editable
 * preset lists. Every value falls back to the built-in default when the user
 * hasn't changed it, so an untouched setting tracks future default updates.
 */
import type { PresetItem, Product, UserSettings } from '@/src/types';
import { DEFAULT_CLOSING_NOTE_TEMPLATE, DEFAULT_INTERNAL_NOTE_TEMPLATE } from '@/shared/noteTemplates';
import { TEAM_NAME as ENV_TEAM_NAME, ESCALATION_TIMEZONE as ENV_ESCALATION_TIMEZONE } from '@/src/lib/branding';

/** Same key useSettings() persists to. */
export const SETTINGS_STORAGE_KEY = 'tsr_preview_user_settings';

export const DEFAULT_TEAM_NAME = ENV_TEAM_NAME;
export const DEFAULT_ESCALATION_TIMEZONE = ENV_ESCALATION_TIMEZONE;

export const DEFAULT_REWRITER_DIRECTIVES: PresetItem[] = [
  { id: 'd-politician', label: "Politician tone: answer without liability", text: "Answer all customer questions with polished authority while strictly avoiding any admission of fault, bugs, or liability" },
  { id: 'd-passive', label: "Passive qualifiers ('anomalies were observed')", text: "Use passive technical phrasing such as 'intermittent anomalies were observed' rather than 'our system failed'" },
  { id: 'd-defer-eta', label: "Defer ETAs without fixed deadlines", text: "State that investigations are ongoing with engineering without committing to a definitive completion deadline" },
  { id: 'd-no-fault', label: "Avoid admitting fault / premature liability", text: "Avoid taking premature liability or confirming unverified bugs ('It appears there may be an intermittent anomaly')" },
  { id: 'd-empathy', label: "Empathy first before limits ('We are so sorry, however...')", text: "Show sincere sympathy for customer impact before stating technical limitations ('We are so sorry for the disruption, however...')" },
  { id: 'd-workaround', label: "Proactively offer alternative workaround", text: "Proactively propose at least one viable alternative workaround or proxy configuration" },
  { id: 'd-steps', label: "1-2-3 numbered resolution steps", text: "Format all remediation instructions into a clear numbered list (1, 2, 3) with exact commands/steps" },
  { id: 'd-human', label: "Remove AI clichés & sound 100% human", text: "Eliminate robotic AI phrases and corporate boilerplate; sound authentic, empathetic, and human" },
  { id: 'd-docs', label: "Reference official documentation", text: "Include reference to relevant official product documentation guides" },
  { id: 'd-next-update', label: "Clear next update expectation / SLA", text: "Clearly state what engineering is doing next and when the customer can expect the next update" },
];

/** Google Cloud products supported out of the box; editable in Settings → Products. */
export const DEFAULT_PRODUCTS: Product[] = [
  { id: 'gcp-general', name: 'Google Cloud', docsUrl: 'https://cloud.google.com/docs', description: 'Google Cloud Platform (GCP): projects, quotas, regions and the console, gcloud CLI and APIs' },
  { id: 'gcp-compute', name: 'Compute Engine', docsUrl: 'https://cloud.google.com/compute/docs', description: 'Virtual machines, disks, images, snapshots and instance groups' },
  { id: 'gcp-gke', name: 'Google Kubernetes Engine (GKE)', docsUrl: 'https://cloud.google.com/kubernetes-engine/docs', description: 'Managed Kubernetes clusters, node pools, Autopilot and upgrades' },
  { id: 'gcp-run', name: 'Cloud Run', docsUrl: 'https://cloud.google.com/run/docs', description: 'Serverless containers: services, jobs, revisions and scaling' },
  { id: 'gcp-storage', name: 'Cloud Storage', docsUrl: 'https://cloud.google.com/storage/docs', description: 'Object storage buckets, storage classes, lifecycle and access control' },
  { id: 'gcp-sql', name: 'Cloud SQL', docsUrl: 'https://cloud.google.com/sql/docs', description: 'Managed MySQL, PostgreSQL and SQL Server instances' },
  { id: 'gcp-bigquery', name: 'BigQuery', docsUrl: 'https://cloud.google.com/bigquery/docs', description: 'Serverless data warehouse: datasets, queries, slots and jobs' },
  { id: 'gcp-networking', name: 'VPC & Cloud Load Balancing', docsUrl: 'https://cloud.google.com/vpc/docs', description: 'VPC networks, firewall rules, Cloud NAT, VPN/Interconnect and load balancers' },
  { id: 'gcp-iam', name: 'IAM', docsUrl: 'https://cloud.google.com/iam/docs', description: 'Roles, permissions, service accounts and organization policies' },
  { id: 'gcp-observability', name: 'Cloud Logging & Monitoring', docsUrl: 'https://cloud.google.com/logging/docs', description: 'Logs, metrics, alerting policies and uptime checks' },
  { id: 'gcp-billing', name: 'Cloud Billing', docsUrl: 'https://cloud.google.com/billing/docs', description: 'Billing accounts, invoices, budgets, credits and SKUs' },
  { id: 'gcp-vertex', name: 'Vertex AI', docsUrl: 'https://cloud.google.com/vertex-ai/docs', description: 'Model training, endpoints, Gemini API on Vertex AI and quotas' },
];

export const DEFAULT_DOC_SCOPES: PresetItem[] = [
  { id: 'gcp', label: 'Google Cloud Documentation', text: 'Official Google Cloud documentation (cloud.google.com/docs), including product docs, release notes, quotas and limits, and the Google Cloud Service Health / status pages' },
  { id: 'any-official', label: 'Any Official Vendor Documentation', text: 'Official vendor and product documentation for the technologies mentioned in the text' },
  { id: 'web-net', label: 'Web, HTTP & Networking Standards', text: 'IETF RFCs (ietf.org, rfc-editor.org), MDN Web Docs (developer.mozilla.org), and W3C specifications' },
  { id: 'k8s-containers', label: 'Kubernetes & Containers', text: 'Kubernetes (kubernetes.io) and Docker (docs.docker.com) official documentation' },
  { id: 'databases', label: 'Databases', text: 'MySQL (dev.mysql.com), PostgreSQL (postgresql.org/docs), Redis (redis.io), and MongoDB (mongodb.com/docs) official documentation' },
  { id: 'security', label: 'Security & Identity', text: 'OWASP (owasp.org), OAuth 2.0 / OpenID Connect specifications, and NIST (nist.gov) official guidance' },
];

/** Team / brand name used in signatures and AI prompts. */
export function teamNameOf(settings?: Partial<UserSettings>): string {
  return settings?.teamName?.trim() || DEFAULT_TEAM_NAME;
}

/** Timezone that escalation templates convert timestamps to. */
export function escalationTimezoneOf(settings?: Partial<UserSettings>): string {
  return settings?.escalationTimezone?.trim() || DEFAULT_ESCALATION_TIMEZONE;
}

/** Format of the Quick Email internal note, below the +++INT+++ line. */
export function internalNoteTemplateOf(settings?: Partial<UserSettings>): string {
  return settings?.internalNoteTemplate?.trim() || DEFAULT_INTERNAL_NOTE_TEMPLATE;
}

/** Format of the Closing Case internal note, below the ___Closing Note___ line. */
export function closingNoteTemplateOf(settings?: Partial<UserSettings>): string {
  return settings?.closingNoteTemplate?.trim() || DEFAULT_CLOSING_NOTE_TEMPLATE;
}

const usable = (list?: PresetItem[]) => (list || []).filter((p) => p?.label?.trim() && p?.text?.trim());

/** Products the team supports: the user's list, or the Google Cloud defaults when never edited. */
export function productsOf(settings?: Partial<UserSettings>): Product[] {
  return (settings?.products ?? DEFAULT_PRODUCTS).filter((p) => p?.name?.trim());
}

/** Rewriter quick directives: the user's list, or the defaults when never edited. */
export function rewriterDirectivesOf(settings?: Partial<UserSettings>): PresetItem[] {
  return settings?.rewriterDirectives ? usable(settings.rewriterDirectives) : DEFAULT_REWRITER_DIRECTIVES;
}

/** Fact Checker documentation scopes: the user's list, or the defaults when never edited. */
export function docScopesOf(settings?: Partial<UserSettings>): PresetItem[] {
  return settings?.docScopes ? usable(settings.docScopes) : DEFAULT_DOC_SCOPES;
}

export const newPresetId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** Settings as last saved, for code outside React (e.g. request headers). */
export function getSavedSettings(): Partial<UserSettings> {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    const value = raw && JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (_) {
    return {};
  }
}

/** Base64 (UTF-8 safe) of the saved team name for the X-Support-Team header, or "" for the default. */
export function encodeTeamHeader(): string {
  const name = getSavedSettings().teamName?.trim();
  if (!name) return '';
  const bytes = new TextEncoder().encode(name.slice(0, 120));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
