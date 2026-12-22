import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  Grid2x2,
  List,
  Plus,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import type { Collection, Platform, Priority, Problem, ProblemStatus } from '@/types';
import {
  bulkUpdateProblems,
  deleteProblem,
  filterAndSortProblems,
  updateProblem,
  type ProblemFilterOptions,
} from '@/services/problems';
import { formatShortDate } from '@/utils/date';
import { DifficultyBadge, PlatformBadge, PriorityBadge, StatusBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface ProblemsPageProps {
  problems: Problem[];
  collections: Collection[];
  onOpenProblem: (id: string) => void;
  onQuickAdd: () => void;
  onRandomUnsolved: () => void;
}

export const ProblemsPage: React.FC<ProblemsPageProps> = ({
  problems,
  collections,
  onOpenProblem,
  onQuickAdd,
  onRandomUnsolved,
}) => {
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState<Platform | 'all'>('all');
  const [status, setStatus] = useState<ProblemStatus | 'all'>('all');
  const [priority, setPriority] = useState<Priority | 'all'>('all');
  const [collectionId, setCollectionId] = useState<string>('all');
  const [tag, setTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<ProblemFilterOptions['sortBy']>('dateBookmarked');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    problems.forEach((p) => p.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [problems]);

  const filtered = useMemo(
    () =>
      filterAndSortProblems(problems, {
        search,
        platform,
        status,
        priority,
        collectionId,
        tag,
        sortBy,
        sortDir,
      }),
    [problems, search, platform, status, priority, collectionId, tag, sortBy, sortDir]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((p) => p.id));
  };

  const handleBulkStatus = async (s: ProblemStatus) => {
    await bulkUpdateProblems(selectedIds, { status: s });
    setSelectedIds([]);
  };

  const handleBulkCollection = async (cid: string) => {
    if (!cid) return;
    await bulkUpdateProblems(selectedIds, { addCollectionId: cid });
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedIds.length} selected problem(s)? Their notes and solutions will also be removed.`)) return;
    for (const id of selectedIds) {
      await deleteProblem(id);
    }
    setSelectedIds([]);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">My Problems</h1>
          <p className="text-xs text-vault-textMuted">
            {filtered.length} of {problems.length} saved problem{problems.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-vault-border bg-vault-card p-0.5">
            <button
              type="button"
              onClick={() => setView('table')}
              className={`rounded-md p-1.5 ${view === 'table' ? 'bg-vault-accentSoft text-vault-accent' : 'text-vault-textDim hover:text-vault-text'}`}
              title="Table view"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`rounded-md p-1.5 ${view === 'grid' ? 'bg-vault-accentSoft text-vault-accent' : 'text-vault-textDim hover:text-vault-text'}`}
              title="Grid view"
            >
              <Grid2x2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <button type="button" onClick={onRandomUnsolved} className="vault-btn-secondary text-xs">
            <Shuffle className="h-3.5 w-3.5 text-cyan-400" />
            Random
          </button>
          <button type="button" onClick={onQuickAdd} className="vault-btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" />
            Add Problem
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="vault-card p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-vault-textDim" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, ID, tags, contest..."
              className="vault-input pl-8 py-1.5 text-xs"
            />
          </div>

          <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform | 'all')} className="vault-input py-1.5 text-xs">
            <option value="all">All Platforms</option>
            <option value="leetcode">LeetCode</option>
            <option value="codeforces">Codeforces</option>
            <option value="other">Other</option>
          </select>

          <select value={status} onChange={(e) => setStatus(e.target.value as ProblemStatus | 'all')} className="vault-input py-1.5 text-xs">
            <option value="all">All Statuses</option>
            <option value="todo">Todo</option>
            <option value="attempted">Attempted</option>
            <option value="solved">Solved</option>
            <option value="revisit">Revisit</option>
            <option value="abandoned">Abandoned</option>
          </select>

          <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} className="vault-input py-1.5 text-xs">
            <option value="all">All Collections</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <div className="flex gap-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ProblemFilterOptions['sortBy'])}
              className="vault-input py-1.5 text-xs"
            >
              <option value="dateBookmarked">Newest</option>
              <option value="lastVisitedAt">Recently Visited</option>
              <option value="title">Title</option>
              <option value="priority">Priority</option>
              <option value="rating">CF Rating</option>
              <option value="confidence">Confidence</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="vault-btn-secondary px-2 py-1 text-xs"
              title="Toggle sort direction"
            >
              {sortDir === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>

        {(allTags.length > 0 || priority !== 'all') && (
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-vault-borderSubtle pt-2">
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'all')} className="vault-input w-auto py-1 text-xs">
              <option value="all">Any Priority</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            {allTags.length > 0 && (
              <select value={tag} onChange={(e) => setTag(e.target.value)} className="vault-input w-auto py-1 text-xs">
                <option value="all">Any Tag</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            )}
            {(search || platform !== 'all' || status !== 'all' || priority !== 'all' || collectionId !== 'all' || tag !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPlatform('all');
                  setStatus('all');
                  setPriority('all');
                  setCollectionId('all');
                  setTag('all');
                }}
                className="text-xs text-vault-accent hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-vault-accent/40 bg-vault-accentSoft px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-medium text-vault-text">
            <CheckSquare className="h-4 w-4 text-vault-accent" />
            {selectedIds.length} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => handleBulkStatus('solved')} className="vault-btn-secondary py-1 text-xs">
              Mark Solved
            </button>
            <button type="button" onClick={() => handleBulkStatus('revisit')} className="vault-btn-secondary py-1 text-xs">
              Mark Revisit
            </button>
            <select
              defaultValue=""
              onChange={(e) => {
                handleBulkCollection(e.target.value);
                e.target.value = '';
              }}
              className="vault-input w-auto py-1 text-xs"
            >
              <option value="">Add to collection...</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button type="button" onClick={handleBulkDelete} className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/30">
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={List}
          title={problems.length === 0 ? 'No problems bookmarked yet' : 'No matching problems'}
          description={
            problems.length === 0
              ? 'Save problems directly from LeetCode or Codeforces, or add your first problem manually.'
              : 'Try broadening your search query or clearing active filters.'
          }
          actionLabel="Add Problem"
          onAction={onQuickAdd}
        />
      ) : view === 'table' ? (
        <div className="vault-card overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-vault-border bg-vault-bg/50 text-[11px] uppercase tracking-wider text-vault-textDim">
              <tr>
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === filtered.length && filtered.length > 0}
                    onChange={toggleSelectAll}
                    className="h-3.5 w-3.5 rounded accent-violet-500"
                  />
                </th>
                <th className="px-3 py-2.5">Problem</th>
                <th className="px-3 py-2.5">Difficulty</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">Tags</th>
                <th className="px-3 py-2.5">Bookmarked</th>
                <th className="w-16 px-3 py-2.5 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vault-borderSubtle">
              {filtered.map((p) => (
                <tr key={p.id} className="group transition-colors hover:bg-vault-cardHover/60">
                  <td className="density-cell px-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="h-3.5 w-3.5 rounded accent-violet-500"
                    />
                  </td>
                  <td className="density-cell px-3">
                    <button
                      type="button"
                      onClick={() => onOpenProblem(p.id)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <PlatformBadge platform={p.platform} />
                      <div>
                        <div className="font-medium text-vault-text group-hover:text-vault-accent">{p.title}</div>
                        <div className="font-mono text-[10px] text-vault-textDim">{p.platformProblemId}</div>
                      </div>
                    </button>
                  </td>
                  <td className="density-cell px-3">
                    <DifficultyBadge difficulty={p.difficulty} rating={p.rating} />
                  </td>
                  <td className="density-cell px-3">
                    <select
                      value={p.status}
                      onChange={(e) => updateProblem(p.id, { status: e.target.value as ProblemStatus })}
                      className="rounded-md border border-transparent bg-transparent py-0.5 text-xs text-vault-text focus:border-vault-accent focus:outline-none"
                    >
                      <option value="todo">Todo</option>
                      <option value="attempted">Attempted</option>
                      <option value="solved">Solved</option>
                      <option value="revisit">Revisit</option>
                      <option value="abandoned">Abandoned</option>
                    </select>
                  </td>
                  <td className="density-cell px-3">
                    <PriorityBadge priority={p.priority} />
                  </td>
                  <td className="density-cell px-3">
                    <div className="flex max-w-[200px] flex-wrap gap-1">
                      {p.tags.slice(0, 2).map((t) => (
                        <span key={t} className="rounded bg-vault-bg px-1.5 py-0.5 text-[10px] text-vault-textMuted">
                          {t}
                        </span>
                      ))}
                      {p.tags.length > 2 && (
                        <span className="text-[10px] text-vault-textDim">+{p.tags.length - 2}</span>
                      )}
                    </div>
                  </td>
                  <td className="density-cell px-3 text-vault-textDim">{formatShortDate(p.dateBookmarked)}</td>
                  <td className="density-cell px-3 text-right">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded p-1 text-vault-textDim hover:bg-vault-bg hover:text-vault-text"
                      title="Open on platform"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <div key={p.id} className="vault-card flex flex-col justify-between p-4 transition-colors hover:border-vault-accent/50">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlatformBadge platform={p.platform} />
                    <DifficultyBadge difficulty={p.difficulty} rating={p.rating} />
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProblem(p.id)}
                  className="mt-2.5 block text-left text-sm font-semibold text-vault-text hover:text-vault-accent"
                >
                  {p.title}
                </button>
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.tags.slice(0, 4).map((t) => (
                    <span key={t} className="rounded bg-vault-bg px-1.5 py-0.5 text-[10px] text-vault-textMuted">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-vault-borderSubtle pt-2.5 text-[11px] text-vault-textDim">
                <PriorityBadge priority={p.priority} />
                <div className="flex items-center gap-2">
                  <span>{formatShortDate(p.dateBookmarked)}</span>
                  <a href={p.url} target="_blank" rel="noreferrer" className="hover:text-vault-text">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
