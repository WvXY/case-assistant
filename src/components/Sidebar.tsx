import { memo } from 'react';
import { ExternalLink, GraduationCap, Keyboard, Moon, PanelLeftClose, PanelLeftOpen, Search, Settings, Sparkles, Sun, type LucideIcon } from 'lucide-react';
import { DIALOG_SKILLS, WORKSPACE_SKILLS, type ActiveModuleType, type DialogSkillId } from '@/src/skills/registry';
import type { TabThemes } from '@/src/lib/tabThemes';

interface SidebarProps {
  activeModule: ActiveModuleType;
  setActiveModule: (module: ActiveModuleType) => void;
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  onOpenTutorial: () => void;
  onOpenShortcuts: () => void;
  onSearch: () => void;
  onOpenDialogSkill: (id: DialogSkillId) => void;
  isCollapsed: boolean;
  onToggleSidebar: () => void;
  colors: TabThemes;
}

const modKey = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
const groups = [...new Set(WORKSPACE_SKILLS.map(m => m.group))];

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50';

function BrandMark() {
  return (
    <div className="size-7 rounded-lg bg-brand text-primary-foreground flex items-center justify-center shrink-0">
      <Sparkles className="size-4" />
    </div>
  );
}

function ProductionLink({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <a
      href="https://casestool.com/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Production version (Googlers only, opens in a new tab)"
      title="Production version (Googlers only) — I use this site for my daily casework."
      className={`mx-2 mb-2 flex shrink-0 items-center justify-center gap-2.5 rounded-lg bg-brand-soft/50 px-2.5 py-2 text-brand transition-colors hover:bg-brand-soft ${FOCUS} ${collapsed ? '' : 'md:justify-start md:py-1.5'}`}
    >
      <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
      {!collapsed && (
        <span className="flex items-center gap-2 md:flex-col md:items-start md:gap-0">
          <span className="text-sm font-medium">Production version</span>
          <span className="text-xs text-muted-foreground">Googlers only</span>
        </span>
      )}
    </a>
  );
}

/** Keeps the current tab visible in the phone tab bar. */
const scrollTabIntoView = (tab: HTMLButtonElement | null) => tab?.scrollIntoView({ block: 'nearest', inline: 'center' });

/** Main navigation: a collapsible sidebar on wide screens, a top bar with scrolling tabs on phones. */
export const Sidebar = memo(function Sidebar({
  activeModule,
  setActiveModule,
  isDarkMode,
  setIsDarkMode,
  onOpenTutorial, onOpenShortcuts, onSearch, onOpenDialogSkill, isCollapsed, onToggleSidebar, colors,
}: SidebarProps) {

  const utilities: { label: string; Icon: LucideIcon; onClick: () => void; isActive?: boolean }[] = [
    ...DIALOG_SKILLS.map(({ id, label, Icon }) => ({ label, Icon, onClick: () => onOpenDialogSkill(id) })),
    { label: 'Shortcuts', Icon: Keyboard, onClick: onOpenShortcuts },
    { label: isDarkMode ? 'Light mode' : 'Dark mode', Icon: isDarkMode ? Sun : Moon, onClick: () => setIsDarkMode(!isDarkMode) },
    { label: 'Settings', Icon: Settings, onClick: () => setActiveModule('settings'), isActive: activeModule === 'settings' },
  ];

  const row = (isActive?: boolean) =>
    `w-full h-9 in-data-[layout-mode=compact]:h-8 rounded-lg flex items-center text-sm transition-colors cursor-pointer ${FOCUS} ${isCollapsed ? 'justify-center' : 'gap-2.5 px-2.5'} ${
      isActive ? 'bg-brand-soft text-brand font-semibold inset-ring-1 inset-ring-brand/20' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
    }`;

  const sidebarButton = (item: { color?: string; label: string; Icon: LucideIcon; onClick: () => void; isActive?: boolean }) => (
    <button
      key={item.label}
      type="button"
      onClick={item.onClick}
      aria-current={item.isActive ? 'page' : undefined}
      data-theme-color={item.color}
      aria-label={item.label}
      title={isCollapsed ? item.label : undefined}
      className={row(item.isActive)}
    >
      <item.Icon className={`size-4 shrink-0 ${item.color ? 'text-brand' : ''}`} />
      {!isCollapsed && <span className="truncate">{item.label}</span>}
    </button>
  );

  return (
    <>
      <aside className={`hidden md:flex flex-col shrink-0 h-full bg-card border-r border-border ${isCollapsed ? 'w-14' : 'w-52 in-data-[layout-mode=compact]:w-48'}`}>
        <div className={`h-14 in-data-[layout-mode=compact]:h-12 flex items-center shrink-0 ${isCollapsed ? 'justify-center' : 'gap-2.5 px-4'}`}>
          <BrandMark />
          {!isCollapsed && <span className="text-sm font-semibold tracking-tight truncate">Case Assistant</span>}
        </div>

        <ProductionLink collapsed={isCollapsed} />
        <div className="px-2 pb-1">
          <button type="button" onClick={onSearch} aria-label="Command palette" title="Command palette (Ctrl/⌘ K)" data-tour="search"
            className={`${row()} bg-muted border border-border`}>
            <Search className="size-4 shrink-0" />
            {!isCollapsed && <>Search<kbd className="ml-auto text-[11px] font-sans">{modKey} K</kbd></>}
          </button>
        </div>
        <nav aria-label="Tools" data-tour="tools" className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-4 in-data-[layout-mode=compact]:space-y-3">
          {groups.map((group) => (
            <div key={group} className="space-y-0.5">
              {!isCollapsed && <p className="px-2.5 pb-1 in-data-[layout-mode=compact]:pb-0.5 text-[12px] font-medium text-muted-foreground">{group}</p>}
              {WORKSPACE_SKILLS.filter(tool => tool.group === group).map(({ id, label, Icon }) =>
                sidebarButton({ label, Icon, color: colors[id], onClick: () => setActiveModule(id), isActive: activeModule === id })
              )}
            </div>
          ))}
        </nav>

        <div className="shrink-0 px-2 py-2 space-y-0.5 border-t border-border">
          {sidebarButton({ label: 'Tutorial', Icon: GraduationCap, onClick: onOpenTutorial })}
          {utilities.map(sidebarButton)}
          {sidebarButton({
            label: isCollapsed ? 'Expand sidebar' : 'Collapse',
            Icon: isCollapsed ? PanelLeftOpen : PanelLeftClose,
            onClick: onToggleSidebar,
          })}
        </div>
      </aside>

      <header className="md:hidden shrink-0 bg-card border-b border-border">
        <div className="h-12 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <BrandMark />
            <span className="text-sm font-semibold tracking-tight truncate">Case Assistant</span>
          </div>
          <div className="flex items-center">
            {[{ label: 'Command palette', Icon: Search, onClick: onSearch, isActive: false }, ...utilities].map(({ label, Icon, onClick, isActive }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                aria-label={label}
                data-tour={onClick === onSearch ? 'search' : undefined}
                className={`size-9 rounded-lg flex items-center justify-center cursor-pointer ${FOCUS} ${isActive ? 'text-brand' : 'text-muted-foreground'}`}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>
        <ProductionLink />
        <nav aria-label="Tools" data-tour="tools" className="flex gap-1 px-2 pb-2 overflow-x-auto no-scrollbar">
          {WORKSPACE_SKILLS.map(({ id, label, Icon }) => (
            <button
              key={id}
              ref={activeModule === id ? scrollTabIntoView : undefined}
              type="button"
              onClick={() => setActiveModule(id)}
              data-theme-color={colors[id]}
              aria-current={activeModule === id ? 'page' : undefined}
              className={`flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm whitespace-nowrap shrink-0 cursor-pointer ${FOCUS} ${
                activeModule === id ? 'bg-brand-soft text-brand font-semibold inset-ring-1 inset-ring-brand/20' : 'text-muted-foreground'
              }`}
            >
              <Icon className="size-4 shrink-0 text-brand" />{label}
            </button>
          ))}
        </nav>
      </header>
    </>
  );
});
