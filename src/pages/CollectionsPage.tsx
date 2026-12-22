import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import type { Collection, Problem } from '@/types';
import { createCollection, deleteCollection } from '@/services/problems';
import { PlatformBadge, StatusBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface CollectionsPageProps {
  collections: Collection[];
  problems: Problem[];
  onOpenProblem: (id: string) => void;
}

const COLORS = ['#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#F43F5E', '#6366F1', '#EC4899'];

export const CollectionsPage: React.FC<CollectionsPageProps> = ({
  collections,
  problems,
  onOpenProblem,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(collections[0]?.id ?? null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [parentId, setParentId] = useState<string>('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const col = await createCollection({
      name,
      description: desc,
      color,
      parentId: parentId || null,
    });
    setName('');
    setDesc('');
    setParentId('');
    setShowCreate(false);
    setSelectedId(col.id);
  };

  const handleDelete = async (c: Collection) => {
    if (!window.confirm(`Delete collection "${c.name}"? Problems inside will stay in your vault.`)) return;
    await deleteCollection(c.id);
    if (selectedId === c.id) setSelectedId(null);
  };

  const activeCol = collections.find((c) => c.id === selectedId) || null;
  const colProblems = activeCol
    ? problems.filter((p) => p.collectionIds.includes(activeCol.id))
    : [];

  const roots = collections.filter((c) => !c.parentId);
  const childrenOf = (id: string) => collections.filter((c) => c.parentId === id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Collections</h1>
          <p className="text-xs text-vault-textMuted">Organize problems into custom and nested lists.</p>
        </div>
        <button type="button" onClick={() => setShowCreate((v) => !v)} className="vault-btn-primary text-xs">
          <Plus className="h-3.5 w-3.5" /> New Collection
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="vault-card space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Collection name"
              className="vault-input text-xs"
              required
              autoFocus
            />
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="vault-input text-xs"
            />
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="vault-input text-xs"
            >
              <option value="">Top-level collection</option>
              {roots.map((r) => (
                <option key={r.id} value={r.id}>Nested under: {r.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-5 w-5 rounded-full transition-transform ${color === c ? 'scale-110 ring-2 ring-white/60' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="vault-btn-secondary py-1.5 text-xs">Cancel</button>
              <button type="submit" className="vault-btn-primary py-1.5 text-xs">Create</button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Tree List */}
        <div className="vault-card space-y-1 p-3">
          {roots.map((c) => {
            const count = problems.filter((p) => p.collectionIds.includes(c.id)).length;
            const nested = childrenOf(c.id);
            const active = selectedId === c.id;
            return (
              <div key={c.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    active ? 'bg-vault-accentSoft text-vault-text' : 'text-vault-textMuted hover:bg-vault-cardHover hover:text-vault-text'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate font-medium">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </span>
                  <span className="text-[11px] text-vault-textDim">{count}</span>
                </button>
                {nested.map((sub) => {
                  const subCount = problems.filter((p) => p.collectionIds.includes(sub.id)).length;
                  const subActive = selectedId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedId(sub.id)}
                      className={`ml-5 mt-0.5 flex w-[calc(100%-1.25rem)] items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                        subActive ? 'bg-vault-accentSoft text-vault-text' : 'text-vault-textMuted hover:bg-vault-cardHover'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: sub.color }} />
                        {sub.name}
                      </span>
                      <span className="text-[10px] text-vault-textDim">{subCount}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Selected Collection View */}
        <div className="vault-card p-5 lg:col-span-2">
          {!activeCol ? (
            <EmptyState
              icon={FolderKanban}
              title="Select a collection"
              description="Choose a collection on the left to inspect its problems or create a new nested list."
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-vault-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeCol.color }} />
                    <h2 className="text-base font-semibold text-vault-text">{activeCol.name}</h2>
                    {activeCol.isDefault && (
                      <span className="rounded bg-vault-bg px-1.5 py-0.5 text-[10px] text-vault-textDim">Default</span>
                    )}
                  </div>
                  {activeCol.description && (
                    <p className="mt-1 text-xs text-vault-textMuted">{activeCol.description}</p>
                  )}
                </div>
                {!activeCol.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleDelete(activeCol)}
                    className="vault-btn-ghost p-1.5 text-rose-400 hover:bg-rose-500/10"
                    title="Delete collection"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {colProblems.length === 0 ? (
                <EmptyState
                  icon={FolderKanban}
                  title="No problems in this collection yet"
                  description="Assign problems to this collection from Quick Add, Problem Workspace, or bulk selection."
                />
              ) : (
                <div className="divide-y divide-vault-borderSubtle">
                  {colProblems.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onOpenProblem(p.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-vault-cardHover/60"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PlatformBadge platform={p.platform} />
                        <span className="truncate text-sm font-medium text-vault-text">{p.title}</span>
                      </div>
                      <StatusBadge status={p.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
