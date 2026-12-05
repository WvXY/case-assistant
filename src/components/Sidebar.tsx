import { memo } from 'react';
import {
  FileCheck, FileStack, Keyboard, MessageSquare, Moon, PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck, Sparkles, Sun, Wand2, Zap,
  type LucideIcon,
} from 'lucide-react';
import { usePersistentState } from '@/src/hooks/usePersistentState';

export type ActiveModuleType = 'quickReply' | 'chatSupport' | 'draftRewriter' | 'settings' | 'closingCase' | 'escalation' | 'factChecker';

interface SidebarProps {
  activeModule: ActiveModuleType;
  setActiveModule: (module: ActiveModuleType) => void;
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  onOpenShortcuts: () => void;
}

interface NavItem {
  id: ActiveModuleType;
  label: string;
  Icon: LucideIcon;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Write',
    items: [
      { id: 'quickReply', label: 'Quick Reply', Icon: Zap },
      { id: 'draftRewriter', label: 'Draft Rewriter', Icon: Wand2 },
      { id: 'chatSupport', label: 'Chat Support', Icon: MessageSquare },
    ],
  },
  {
    title: 'Review and close',
    items: [
      { id: 'factChecker', label: 'Fact Checker', Icon: ShieldCheck },
      { id: 'closingCase', label: 'Closing Case', Icon: FileCheck },
      { id: 'escalation', label: 'Escalation', Icon: FileStack },
    ],
  },
];

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50';

function BrandMark() {
  return (
    <div className="size-7 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
      <Sparkles className="size-4" />
    </div>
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
  onOpenShortcuts,
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = usePersistentState('tsr_sidebar_collapsed', false);

  const utilities: { label: string; Icon: LucideIcon; onClick: () => void; isActive?: boolean }[] = [
    { label: 'Shortcuts', Icon: Keyboard, onClick: onOpenShortcuts },
    { label: isDarkMode ? 'Light mode' : 'Dark mode', Icon: isDarkMode ? Sun : Moon, onClick: () => setIsDarkMode(!isDarkMode) },
    { label: 'Settings', Icon: Settings, onClick: () => setActiveModule('settings'), isActive: activeModule === 'settings' },
  ];

  const row = (isActive?: boolean) =>
    `w-full h-9 in-data-[layout-mode=compact]:h-8 rounded-lg flex items-center text-sm transition-colors cursor-pointer ${FOCUS} ${isCollapsed ? 'justify-center' : 'gap-2.5 px-2.5'} ${
      isActive ? 'bg-brand-soft text-brand font-medium' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
    }`;

  const sidebarButton = (item: { label: string; Icon: LucideIcon; onClick: () => void; isActive?: boolean }) => (
    <button
      key={item.label}
      type="button"
      onClick={item.onClick}
      aria-current={item.isActive ? 'page' : undefined}
      aria-label={item.label}
      title={isCollapsed ? item.label : undefined}
      className={row(item.isActive)}
    >
      <item.Icon className="size-4 shrink-0" />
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

        <nav aria-label="Tools" className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-4 in-data-[layout-mode=compact]:space-y-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              {!isCollapsed && <p className="px-2.5 pb-1 in-data-[layout-mode=compact]:pb-0.5 text-[12px] font-medium text-muted-foreground">{group.title}</p>}
              {group.items.map(({ id, label, Icon }) =>
                sidebarButton({ label, Icon, onClick: () => setActiveModule(id), isActive: activeModule === id })
              )}
            </div>
          ))}
        </nav>

        <div className="shrink-0 px-2 py-2 space-y-0.5 border-t border-border">
          {utilities.map(sidebarButton)}
          {sidebarButton({
            label: isCollapsed ? 'Expand sidebar' : 'Collapse',
            Icon: isCollapsed ? PanelLeftOpen : PanelLeftClose,
            onClick: () => setIsCollapsed(!isCollapsed),
          })}
        </div>
      </aside>

      <header className="md:hidden shrink-0 bg-card border-b border-border">
        <div className="h-12 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrandMark />
            <span className="text-sm font-semibold tracking-tight">Case Assistant</span>
          </div>
          <div className="flex items-center">
            {utilities.map(({ label, Icon, onClick, isActive }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                aria-label={label}
                className={`size-9 rounded-lg flex items-center justify-center cursor-pointer ${FOCUS} ${isActive ? 'text-brand' : 'text-muted-foreground'}`}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>
        <nav aria-label="Tools" className="flex gap-1 px-2 pb-2 overflow-x-auto no-scrollbar">
          {NAV_GROUPS.flatMap((group) => group.items).map(({ id, label }) => (
            <button
              key={id}
              ref={activeModule === id ? scrollTabIntoView : undefined}
              type="button"
              onClick={() => setActiveModule(id)}
              aria-current={activeModule === id ? 'page' : undefined}
              className={`h-9 px-3 rounded-lg text-sm whitespace-nowrap shrink-0 cursor-pointer ${FOCUS} ${
                activeModule === id ? 'bg-brand-soft text-brand font-medium' : 'text-muted-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>
    </>
  );
});
