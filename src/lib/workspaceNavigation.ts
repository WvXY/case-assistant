import { resolveWorkspace, type ActiveModuleType } from '@/src/skills/registry';

export { WORKSPACE_SKILLS as WORKSPACE_MODULES, type ActiveModuleType, type ToolId } from '@/src/skills/registry';

export function normalizeWorkspaceModule(raw: string | null): ActiveModuleType {
  return resolveWorkspace(raw)?.id ?? 'settings';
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
