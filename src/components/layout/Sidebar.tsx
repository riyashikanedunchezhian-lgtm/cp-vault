import React from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Database,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import type { PageRoute, ThemeMode } from '@/types';
import { APP_VERSION } from '@/utils/constants';
import { formatShortDate } from '@/utils/date';
import { VaultLogo } from '@/components/ui/Badges';

interface SidebarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  dueRevisionsCount: number;
  problemCount: number;
  storageUsedLabel: string;
  lastBackupAt?: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const PRIMARY_NAV: Array<{ id: PageRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'problems', label: 'My Problems', icon: ListChecks },
  { id: 'collections', label: 'Collections', icon: FolderKanban },
  { id: 'knowledge-vault', label: 'Knowledge Vault', icon: BookOpen },
  { id: 'revisions', label: 'Revision Queue', icon: RotateCcw },
  { id: 'planner', label: 'Study Planner', icon: Calendar },
  { id: 'contests', label: 'Contest Arena', icon: Trophy },
  { id: 'topics', label: 'Topic Mastery', icon: Target },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MODE_NAV: Array<{ id: PageRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'focus', label: 'Focus Mode', icon: Clock },
  { id: 'virtual-contest', label: 'Virtual Contest', icon: Swords },
  { id: 'practice', label: 'Practice Mode', icon: Zap },
  { id: 'data-management', label: 'Data & Backups', icon: Database },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  dueRevisionsCount,
  problemCount,
  storageUsedLabel,
  lastBackupAt,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: PageRoute) => {
    onNavigate(id);
    onCloseMobile?.();
  };

  const navContent = (
    <aside className="flex h-full w-60 flex-col border-r border-vault-border bg-vault-sidebar">
      {/* Brand */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-vault-border px-4">
        <VaultLogo size={26} />
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight text-vault-text">CP Vault</div>
          <div className="truncate text-[10px] text-vault-textDim">Think Better. Solve Deeper.</div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        <div className="space-y-0.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              activePage === item.id ||
              (item.id === 'problems' && activePage === 'problem-detail');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-vault-accentSoft text-vault-text'
                    : 'text-vault-textMuted hover:bg-vault-cardHover hover:text-vault-text'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-vault-accent' : 'text-vault-textDim group-hover:text-vault-textMuted'
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === 'revisions' && dueRevisionsCount > 0 && (
                  <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-400">
                    {dueRevisionsCount}
                  </span>
                )}
                {item.id === 'problems' && problemCount > 0 && (
                  <span className="text-[11px] text-vault-textDim">{problemCount}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-vault-textDim">
          Workspace Modes
        </div>
        <div className="space-y-0.5">
          {MODE_NAV.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-vault-accentSoft text-vault-text'
                    : 'text-vault-textMuted hover:bg-vault-cardHover hover:text-vault-text'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? 'text-vault-accent' : 'text-vault-textDim group-hover:text-vault-textMuted'
                  }`}
                />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Status */}
      <div className="shrink-0 space-y-2 border-t border-vault-border p-3 text-[11px]">
        <div className="flex items-center justify-between text-vault-textMuted">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Local Storage
          </span>
          <span className="font-mono text-[10px] text-vault-textDim">{storageUsedLabel}</span>
        </div>
        <div className="flex items-center justify-between text-vault-textDim">
          <span>Backup</span>
          <span>{lastBackupAt ? formatShortDate(lastBackupAt) : 'Not yet'}</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-md border border-vault-border bg-vault-card px-2 py-1 text-[11px] text-vault-textMuted hover:text-vault-text"
          >
            {theme === 'light' ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
          <span className="font-mono text-[10px] text-vault-textDim">v{APP_VERSION}</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop */}
      <div className="hidden h-screen shrink-0 lg:block">{navContent}</div>
      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-black/60 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile?.();
          }}
        >
          <div className="h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
