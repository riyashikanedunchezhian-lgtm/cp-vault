import React from 'react';
import { Bell, Menu, Plus, Search, Settings } from 'lucide-react';
import type { PageRoute } from '@/types';

const PAGE_LABELS: Record<PageRoute, string> = {
  onboarding: 'Welcome',
  overview: 'Overview',
  problems: 'My Problems',
  'problem-detail': 'Problem Workspace',
  collections: 'Collections',
  'knowledge-vault': 'Knowledge Vault',
  revisions: 'Revision Queue',
  planner: 'Study Planner',
  contests: 'Contest Arena',
  'virtual-contest': 'Virtual Contest',
  practice: 'Practice Mode',
  topics: 'Topic Mastery',
  analytics: 'Analytics',
  focus: 'Focus Mode',
  settings: 'Settings',
  'data-management': 'Data & Backups',
};

interface TopHeaderProps {
  activePage: PageRoute;
  breadcrumbExtra?: string;
  dueRevisionsCount: number;
  onOpenCommandPalette: () => void;
  onQuickAdd: () => void;
  onNavigate: (page: PageRoute) => void;
  onOpenMobileMenu: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activePage,
  breadcrumbExtra,
  dueRevisionsCount,
  onOpenCommandPalette,
  onQuickAdd,
  onNavigate,
  onOpenMobileMenu,
}) => (
  <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-vault-border bg-vault-sidebar/70 px-4 backdrop-blur-sm lg:px-6">
    <div className="flex min-w-0 items-center gap-2.5">
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="vault-btn-ghost p-1.5 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-4 w-4" />
      </button>
      <div className="flex min-w-0 items-center gap-1.5 text-sm">
        <span className="hidden text-vault-textDim sm:inline">CP Vault</span>
        <span className="hidden text-vault-textDim sm:inline">/</span>
        <span className="truncate font-medium text-vault-text">{PAGE_LABELS[activePage]}</span>
        {breadcrumbExtra && (
          <>
            <span className="text-vault-textDim">/</span>
            <span className="truncate text-vault-textMuted">{breadcrumbExtra}</span>
          </>
        )}
      </div>
    </div>

    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onOpenCommandPalette}
        className="hidden h-8 w-56 items-center justify-between rounded-lg border border-vault-border bg-vault-bg px-2.5 text-xs text-vault-textDim transition-colors hover:border-vault-accent/60 hover:text-vault-textMuted md:flex lg:w-64"
      >
        <span className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5" />
          Search vault...
        </span>
        <span className="kbd">⌘K</span>
      </button>

      <button
        type="button"
        onClick={onOpenCommandPalette}
        className="vault-btn-ghost p-2 md:hidden"
        aria-label="Search"
      >
        <Search className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => onNavigate('revisions')}
        className="vault-btn-ghost relative p-2"
        title={dueRevisionsCount > 0 ? `${dueRevisionsCount} revision(s) due` : 'No revisions due'}
      >
        <Bell className="h-4 w-4" />
        {dueRevisionsCount > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
        )}
      </button>

      <button type="button" onClick={onQuickAdd} className="vault-btn-primary h-8 px-3 text-xs">
        <Plus className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Quick Add</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('settings')}
        className="vault-btn-ghost p-2"
        title="Settings"
      >
        <Settings className="h-4 w-4" />
      </button>
    </div>
  </header>
);
