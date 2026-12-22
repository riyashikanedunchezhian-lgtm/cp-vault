import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Database,
  Download,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Shuffle,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import type { Collection, Note, PageRoute, Problem } from '@/types';
import { PlatformBadge } from '@/components/ui/Badges';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  problems: Problem[];
  collections: Collection[];
  notes: Note[];
  onNavigate: (page: PageRoute, problemId?: string) => void;
  onQuickAdd: () => void;
  onRandomUnsolved: () => void;
  onToggleTheme: () => void;
  onExportJson: () => void;
}

interface CmdItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  problems,
  collections,
  notes,
  onNavigate,
  onQuickAdd,
  onRandomUnsolved,
  onToggleTheme,
  onExportJson,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const items = useMemo<CmdItem[]>(() => {
    const q = query.trim().toLowerCase();
    const actions: CmdItem[] = [
      { id: 'act-add', group: 'Actions', label: 'Add Problem', hint: 'Quick add', icon: <Plus className="h-4 w-4 text-vault-accent" />, action: () => { onClose(); onQuickAdd(); } },
      { id: 'act-rand', group: 'Actions', label: 'Open Random Unsolved Problem', icon: <Shuffle className="h-4 w-4 text-cyan-400" />, action: () => { onClose(); onRandomUnsolved(); } },
      { id: 'act-focus', group: 'Actions', label: 'Start Focus Timer', icon: <Clock className="h-4 w-4 text-amber-400" />, action: () => { onClose(); onNavigate('focus'); } },
      { id: 'act-theme', group: 'Actions', label: 'Toggle Theme (Dark / Light)', icon: <Moon className="h-4 w-4 text-slate-400" />, action: () => { onClose(); onToggleTheme(); } },
      { id: 'act-export', group: 'Actions', label: 'Export Vault Backup (JSON)', icon: <Download className="h-4 w-4 text-emerald-400" />, action: () => { onClose(); onExportJson(); } },
    ];

    const nav: CmdItem[] = [
      { id: 'nav-overview', group: 'Navigation', label: 'Overview Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, action: () => { onClose(); onNavigate('overview'); } },
      { id: 'nav-problems', group: 'Navigation', label: 'My Problems', icon: <ListChecks className="h-4 w-4" />, action: () => { onClose(); onNavigate('problems'); } },
      { id: 'nav-collections', group: 'Navigation', label: 'Collections', icon: <FolderKanban className="h-4 w-4" />, action: () => { onClose(); onNavigate('collections'); } },
      { id: 'nav-vault', group: 'Navigation', label: 'Knowledge Vault', icon: <BookOpen className="h-4 w-4" />, action: () => { onClose(); onNavigate('knowledge-vault'); } },
      { id: 'nav-rev', group: 'Navigation', label: 'Revision Queue', icon: <RotateCcw className="h-4 w-4" />, action: () => { onClose(); onNavigate('revisions'); } },
      { id: 'nav-planner', group: 'Navigation', label: 'Study Planner', icon: <Calendar className="h-4 w-4" />, action: () => { onClose(); onNavigate('planner'); } },
      { id: 'nav-contests', group: 'Navigation', label: 'Contest Arena', icon: <Trophy className="h-4 w-4" />, action: () => { onClose(); onNavigate('contests'); } },
      { id: 'nav-vc', group: 'Navigation', label: 'Virtual Contest Mode', icon: <Swords className="h-4 w-4" />, action: () => { onClose(); onNavigate('virtual-contest'); } },
      { id: 'nav-practice', group: 'Navigation', label: 'Practice & Weak Topic Mode', icon: <Zap className="h-4 w-4" />, action: () => { onClose(); onNavigate('practice'); } },
      { id: 'nav-topics', group: 'Navigation', label: 'Topic Mastery', icon: <Target className="h-4 w-4" />, action: () => { onClose(); onNavigate('topics'); } },
      { id: 'nav-analytics', group: 'Navigation', label: 'Analytics Center', icon: <BarChart3 className="h-4 w-4" />, action: () => { onClose(); onNavigate('analytics'); } },
      { id: 'nav-data', group: 'Navigation', label: 'Data Management & Backups', icon: <Database className="h-4 w-4" />, action: () => { onClose(); onNavigate('data-management'); } },
      { id: 'nav-settings', group: 'Navigation', label: 'Settings', icon: <Settings className="h-4 w-4" />, action: () => { onClose(); onNavigate('settings'); } },
    ];

    const probItems: CmdItem[] = problems
      .filter((p) => !q || `${p.title} ${p.platformProblemId} ${p.tags.join(' ')} ${p.platform}`.toLowerCase().includes(q))
      .slice(0, 8)
      .map((p) => ({
        id: `prob-${p.id}`,
        group: 'Problems',
        label: p.title,
        hint: p.difficulty,
        icon: <PlatformBadge platform={p.platform} />,
        action: () => { onClose(); onNavigate('problem-detail', p.id); },
      }));

    const colItems: CmdItem[] = collections
      .filter((c) => q && c.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({
        id: `col-${c.id}`,
        group: 'Collections',
        label: c.name,
        icon: <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />,
        action: () => { onClose(); onNavigate('collections'); },
      }));

    const noteProbIds = new Set(
      q
        ? notes
            .filter((n) => `${n.intuition} ${n.algorithm} ${n.observations} ${n.markdownNotes}`.toLowerCase().includes(q))
            .map((n) => n.problemId)
        : []
    );
    const noteItems: CmdItem[] = q
      ? problems
          .filter((p) => noteProbIds.has(p.id))
          .slice(0, 4)
          .map((p) => ({
            id: `note-${p.id}`,
            group: 'Notes Match',
            label: `Note: ${p.title}`,
            icon: <BookOpen className="h-4 w-4 text-cyan-400" />,
            action: () => { onClose(); onNavigate('problem-detail', p.id); },
          }))
      : [];

    const filteredActions = q ? actions.filter((a) => a.label.toLowerCase().includes(q)) : actions;
    const filteredNav = q ? nav.filter((n) => n.label.toLowerCase().includes(q)) : nav;

    return [...filteredActions, ...probItems, ...colItems, ...noteItems, ...filteredNav];
  }, [query, problems, collections, notes, onClose, onNavigate, onQuickAdd, onRandomUnsolved, onToggleTheme, onExportJson]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, selectedIndex, onClose]);

  if (!open) return null;

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-vault-border bg-vault-card shadow-panel">
        <div className="flex items-center gap-2.5 border-b border-vault-border px-4 py-3">
          <Search className="h-4 w-4 text-vault-textDim" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search problems, collections, notes, or jump to a command..."
            className="w-full bg-transparent text-sm text-vault-text placeholder:text-vault-textDim focus:outline-none"
            autoFocus
          />
          <span className="kbd">ESC</span>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-vault-textMuted">No matching commands or problems.</div>
          ) : (
            items.map((item, idx) => {
              const showHeader = item.group !== lastGroup;
              lastGroup = item.group;
              const active = idx === selectedIndex;
              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <div className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-vault-textDim">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.action}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      active ? 'bg-vault-accentSoft text-vault-text' : 'text-vault-textMuted hover:bg-vault-cardHover'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.hint && <span className="ml-2 shrink-0 text-[11px] text-vault-textDim">{item.hint}</span>}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
