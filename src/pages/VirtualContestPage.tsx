import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, Square, Swords } from 'lucide-react';
import type { ContestAttempt, Problem } from '@/types';
import { db } from '@/database/db';
import { logActivity } from '@/services/problems';
import { formatDuration } from '@/utils/date';
import { createUid } from '@/utils/id';
import { DifficultyBadge, PlatformBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface VirtualContestPageProps {
  problems: Problem[];
  attempts: ContestAttempt[];
}

export const VirtualContestPage: React.FC<VirtualContestPageProps> = ({ problems, attempts }) => {
  const [name, setName] = useState('Virtual Practice Set');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [active, setActive] = useState<ContestAttempt | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!active || active.completed) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - new Date(active.startedAt).getTime()) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleStart = async () => {
    if (selectedIds.length === 0) return;
    const results: ContestAttempt['results'] = {};
    for (const id of selectedIds) results[id] = { attempts: 0, solved: false, confidence: 3 };
    const attempt: ContestAttempt = {
      id: createUid('vc'),
      name: name.trim() || 'Virtual Contest',
      problemIds: [...selectedIds],
      durationMinutes: Number(durationMinutes) || 90,
      startedAt: new Date().toISOString(),
      results,
      notes: '',
      completed: false,
    };
    await db.contestAttempts.add(attempt);
    setActive(attempt);
    setElapsedSec(0);
    setNotes('');
  };

  const updateResult = async (pid: string, patch: Partial<ContestAttempt['results'][string]>) => {
    if (!active) return;
    const next: ContestAttempt = {
      ...active,
      results: {
        ...active.results,
        [pid]: { ...active.results[pid], ...patch },
      },
    };
    setActive(next);
    await db.contestAttempts.put(next);
  };

  const handleFinish = async () => {
    if (!active) return;
    const done: ContestAttempt = {
      ...active,
      notes,
      endedAt: new Date().toISOString(),
      completed: true,
    };
    await db.contestAttempts.put(done);
    await logActivity({ type: 'contest_completed' });
    setActive(null);
    setSelectedIds([]);
  };

  const remaining = active ? Math.max(0, active.durationMinutes * 60 - elapsedSec) : 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-vault-text">Virtual Contest Mode</h1>
        <p className="text-xs text-vault-textMuted">Simulate timed contests using your saved problems.</p>
      </div>

      {active ? (
        <div className="space-y-4">
          <div className="vault-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="text-xs uppercase tracking-wider text-vault-accent">Live Virtual Contest</div>
              <h2 className="text-lg font-bold text-vault-text">{active.name}</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="font-mono text-2xl font-bold text-cyan-400">{formatDuration(remaining)}</div>
              <button type="button" onClick={handleFinish} className="vault-btn-primary text-xs">
                <Square className="h-3.5 w-3.5" /> Finish & Summarize
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {active.problemIds.map((pid, idx) => {
              const p = problems.find((x) => x.id === pid);
              if (!p) return null;
              const r = active.results[pid];
              return (
                <div key={pid} className="vault-card flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-vault-accent">{String.fromCharCode(65 + idx)}</span>
                    <PlatformBadge platform={p.platform} />
                    <a href={p.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-vault-text hover:underline">
                      {p.title}
                    </a>
                    <DifficultyBadge difficulty={p.difficulty} rating={p.rating} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => updateResult(pid, { attempts: r.attempts + 1 })}
                      className="vault-btn-secondary py-1 text-xs"
                    >
                      Attempt ({r.attempts})
                    </button>
                    <button
                      type="button"
                      onClick={() => updateResult(pid, { solved: !r.solved, solvedAtMinutes: Math.round(elapsedSec / 60) })}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                        r.solved ? 'bg-emerald-500/20 text-emerald-400' : 'border border-vault-border bg-vault-bg text-vault-textMuted'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> {r.solved ? 'Solved' : 'Mark Solved'}
                    </button>
                    <select
                      value={r.confidence}
                      onChange={(e) => updateResult(pid, { confidence: Number(e.target.value) })}
                      className="vault-input w-auto py-1 text-xs"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>Conf {n}/5</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="vault-card p-4">
            <label className="mb-1 block text-xs font-semibold text-vault-text">Performance Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Time allocation, bottlenecks, penalties, and upsolve plan..."
              className="vault-input text-xs"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {problems.length === 0 ? (
            <EmptyState
              icon={Swords}
              title="Bookmark problems first"
              description="Virtual Contest Mode builds custom timed problem sets from problems saved in your vault."
            />
          ) : (
            <div className="vault-card p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Contest title" className="vault-input sm:col-span-2 text-xs" />
                <input type="number" value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} min={10} max={300} placeholder="Duration (min)" className="vault-input text-xs" />
              </div>
              <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-lg border border-vault-border bg-vault-bg/50 p-2">
                {problems.map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs hover:bg-vault-cardHover">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleSelect(p.id)} className="h-3.5 w-3.5 rounded accent-violet-500" />
                      <PlatformBadge platform={p.platform} />
                      <span className="text-vault-text">{p.title}</span>
                    </span>
                    <DifficultyBadge difficulty={p.difficulty} rating={p.rating} />
                  </label>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-vault-textDim">{selectedIds.length} problem(s) selected</span>
                <button type="button" onClick={handleStart} disabled={selectedIds.length === 0} className="vault-btn-primary text-xs">
                  <Play className="h-3.5 w-3.5" /> Start Virtual Contest
                </button>
              </div>
            </div>
          )}

          {attempts.length > 0 && (
            <div className="vault-card p-4 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-vault-textDim">Past Virtual Contests</h2>
              {attempts.map((a) => {
                const solvedCount = Object.values(a.results).filter((r) => r.solved).length;
                return (
                  <div key={a.id} className="flex items-center justify-between rounded-lg border border-vault-border bg-vault-bg/60 px-3 py-2 text-xs">
                    <div>
                      <div className="font-medium text-vault-text">{a.name}</div>
                      <div className="text-[11px] text-vault-textDim">{a.durationMinutes} min · {a.notes || 'No notes'}</div>
                    </div>
                    <span className="font-mono font-semibold text-emerald-400">
                      {solvedCount} / {a.problemIds.length} solved
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
