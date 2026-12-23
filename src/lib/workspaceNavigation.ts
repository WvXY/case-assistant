import { FileCheck, FileStack, Mail, MessageSquare, Network, ShieldCheck, Wand2, Zap } from 'lucide-react';

/** Shared by the desktop rail, phone tabs, command palette and keyboard shortcuts. */
export const WORKSPACE_MODULES = [
  { id: 'caseUnderstander', label: 'Understand Case', Icon: Network, group: 'Investigate', key: 1, keywords: 'analyze triage timeline topology root cause graph' },
  { id: 'factChecker', label: 'Fact Checker', Icon: ShieldCheck, group: 'Investigate', key: 8, keywords: 'verify claims sources documentation citations' },
  { id: 'quickReply', label: 'Quick Reply', Icon: Zap, group: 'Write', key: 2, keywords: 'email notes concise default extended' },
  { id: 'draftRewriter', label: 'Draft Rewriter', Icon: Wand2, group: 'Write', key: 3, keywords: 'review rewrite skills tone risk persona' },
  { id: 'chatSupport', label: 'Chat Support', Icon: MessageSquare, group: 'Write', key: 4, keywords: 'live conversation sessions' },
  { id: 'closingCase', label: 'Closing Case', Icon: FileCheck, group: 'Write', key: 5, keywords: 'close resolved no response' },
  { id: 'escalation', label: 'Escalation', Icon: FileStack, group: 'Escalate & reuse', key: 6, keywords: 'consult bug incident handover template' },
  { id: 'templates', label: 'Email Templates', Icon: Mail, group: 'Escalate & reuse', key: 7, keywords: 'library reusable placeholders optimize' },
] as const;

export type ToolId = (typeof WORKSPACE_MODULES)[number]['id'];
export type ActiveModuleType = ToolId | 'settings';

export function normalizeWorkspaceModule(raw: string | null): ActiveModuleType {
  if (raw === 'consult') return 'escalation';
  if (raw === 'settings') return raw;
  return WORKSPACE_MODULES.find(tool => tool.id === raw)?.id ?? 'caseUnderstander';
}

export function filterCommands<T extends { label: string; keywords: string }>(entries: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...entries];
  const tokens = q.split(/\s+/);
  const rank = ({ label }: T) => label.toLowerCase().startsWith(q) ? 0 : 1;
  return entries.filter(({ label, keywords }) => {
    const text = `${label} ${keywords}`.toLowerCase();
    return tokens.every(token => text.includes(token));
  }).sort((a, b) => rank(a) - rank(b));
}
