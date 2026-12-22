import React, { useMemo, useState } from 'react';
import { Calendar as CalIcon, CheckCircle2, Flame, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { Problem, Revision, RevisionRating } from '@/types';
import { db } from '@/database/db';
import {
  bucketRevisions,
  calculateNextRevision,
  computeRevisionStats,
  createInitialRevision,
} from '@/revision/engine';
import { logActivity } from '@/services/problems';
import { formatRelativeDateKey, getLastNDaysKeys, toLocalDateKey } from '@/utils/date';
import { DifficultyBadge, PlatformBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface RevisionQueuePageProps {
  problems: Problem[];
  revisions: Revision[];
  defaultIntervals: number[];
  onOpenProblem: (id: string) => void;
}

export const RevisionQueuePage: React.FC<RevisionQueuePageProps> = ({
  problems,
  revisions,
  defaultIntervals,
  onOpenProblem,
}) => {
  const [tab, setTab] = useState<'queue' | 'calendar' | 'recall'>('queue');
  const [selectedProblemId, setSelectedProblemId] = useState('');
  const [startOffset, setStartOffset] = useState('0');
  const todayKey = toLocalDateKey();

  const probMap = useMemo(() => new Map(problems.map((p) => [p.id, p])), [problems]);
  const buckets = useMemo(() => bucketRevisions(revisions, todayKey), [revisions, todayKey]);
  const stats = useMemo(() => computeRevisionStats(revisions, problems), [revisions, problems]);

  const unscheduled = useMemo(() => {
    const existing = new Set(revisions.map((r) => r.problemId));
    return problems.filter((p) => !existing.has(p.id));
  }, [problems, revisions]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProblemId) return;
    await db.revisions.add(
      createInitialRevision(selectedProblemId, {
        customIntervals: defaultIntervals,
        startDaysFromNow: Math.max(0, Number(startOffset) || 0),
      })
    );
    setSelectedProblemId('');
  };

  const handleRate = async (rev: Revision, rating: RevisionRating) => {
    const next = calculateNextRevision(rev, rating, todayKey);
    await db.revisions.put(next);
    const p = probMap.get(rev.problemId);
    await logActivity({
      type: 'revision_completed',
      problemId: rev.problemId,
      topic: p?.tags[0],
      meta: { rating, nextDays: next.intervalDays },
    });
  };

  const calendarDays = useMemo(() => getLastNDaysKeys(21, todayKey).slice(-7).concat(
    Array.from({ length: 14 }, (_, i) => {
      const dt = new Date();
      dt.setDate(dt.getDate() + i + 1);
      return toLocalDateKey(dt);
    })
  ), [todayKey]);

  const renderCard = (rev: Revision) => {
    const p = probMap.get(rev.problemId);
    if (!p) return null;
    const overdue = rev.dueDate < todayKey;
    return (
      <div key={rev.id} className="vault-card p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <PlatformBadge platform={p.platform} />
            <button
              type="button"
              onClick={() => onOpenProblem(p.id)}
              className="truncate text-sm font-semibold text-vault-text hover:text-vault-accent"
            >
              {p.title}
            </button>
            <DifficultyBadge difficulty={p.difficulty} rating={p.rating} />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                overdue
                  ? 'bg-rose-500/15 text-rose-400'
                  : rev.dueDate === todayKey
                  ? 'bg-cyan-500/15 text-cyan-400'
                  : 'bg-vault-bg text-vault-textMuted'
              }`}
            >
              {formatRelativeDateKey(rev.dueDate, todayKey)}
            </span>
            <button
              type="button"
              onClick={() => db.revisions.delete(rev.id)}
              className="vault-btn-ghost p-1 text-vault-textDim hover:text-rose-400"
              title="Remove from queue"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-vault-textDim">
          <span>Interval: {rev.intervalDays}d</span>
          <span>Reviews: {rev.reviewCount}</span>
          <span>Streak: {rev.streak}</span>
          <span>Ease: {rev.easeFactor.toFixed(2)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => handleRate(rev, 'forgot')}
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/20"
          >
            Forgot Completely
          </button>
          <button
            type="button"
            onClick={() => handleRate(rev, 'hints')}
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-400 hover:bg-amber-500/20"
          >
            Needed Hints
          </button>
          <button
            type="button"
            onClick={() => handleRate(rev, 'hard')}
            className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-400 hover:bg-cyan-500/20"
          >
            With Difficulty
          </button>
          <button
            type="button"
            onClick={() => handleRate(rev, 'easy')}
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20"
          >
            Remembered Easily
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Revision Queue</h1>
          <p className="text-xs text-vault-textMuted">
            Timezone-safe spaced repetition ({defaultIntervals.join(', ')} day default intervals).
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="vault-card p-4">
          <div className="text-xs text-vault-textMuted">Overdue</div>
          <div className="mt-1 text-2xl font-bold text-rose-400">{buckets.overdue.length}</div>
        </div>
        <div className="vault-card p-4">
          <div className="text-xs text-vault-textMuted">Due Today</div>
          <div className="mt-1 text-2xl font-bold text-cyan-400">{buckets.today.length}</div>
        </div>
        <div className="vault-card p-4">
          <div className="flex items-center justify-between text-xs text-vault-textMuted">
            <span>Success Rate</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-vault-text">
            {stats.totalReviews > 0 ? `${stats.successRate}%` : '—'}
          </div>
        </div>
        <div className="vault-card p-4">
          <div className="flex items-center justify-between text-xs text-vault-textMuted">
            <span>Best Recall Streak</span>
            <Flame className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-vault-text">{stats.bestStreak}</div>
        </div>
      </div>

      {/* Manual Schedule Form */}
      {unscheduled.length > 0 && (
        <form onSubmit={handleSchedule} className="vault-card flex flex-wrap items-center gap-2 p-3">
          <select
            value={selectedProblemId}
            onChange={(e) => setSelectedProblemId(e.target.value)}
            className="vault-input min-w-[220px] flex-1 py-1.5 text-xs"
            required
          >
            <option value="">Schedule a problem for revision...</option>
            {unscheduled.map((p) => (
              <option key={p.id} value={p.id}>{p.title} ({p.platform})</option>
            ))}
          </select>
          <select
            value={startOffset}
            onChange={(e) => setStartOffset(e.target.value)}
            className="vault-input w-auto py-1.5 text-xs"
          >
            <option value="0">Due Today</option>
            <option value="1">In 1 day</option>
            <option value="3">In 3 days</option>
            <option value="7">In 7 days</option>
            <option value="14">In 14 days</option>
            <option value="30">In 30 days</option>
          </select>
          <button type="submit" className="vault-btn-primary py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Schedule
          </button>
        </form>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-vault-border">
        {[
          { id: 'queue' as const, label: `Queue (${buckets.totalDue} due)` },
          { id: 'calendar' as const, label: 'Revision Calendar' },
          { id: 'recall' as const, label: 'Topic Recall' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2 text-xs font-medium ${
              tab === t.id ? 'border-vault-accent text-vault-text' : 'border-transparent text-vault-textMuted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'queue' && (
        <div className="space-y-5">
          {buckets.overdue.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-rose-400">Overdue</h2>
              {buckets.overdue.map(renderCard)}
            </div>
          )}
          {buckets.today.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Today</h2>
              {buckets.today.map(renderCard)}
            </div>
          )}
          {buckets.upcoming.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-vault-textDim">Upcoming</h2>
              {buckets.upcoming.map(renderCard)}
            </div>
          )}
          {revisions.length === 0 && (
            <EmptyState
              icon={RotateCcw}
              title="No revisions scheduled"
              description="Add a problem above or from its Problem Workspace to begin spaced repetition."
            />
          )}
        </div>
      )}

      {tab === 'calendar' && (
        <div className="vault-card p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-vault-textMuted">
            <CalIcon className="h-3.5 w-3.5 text-vault-accent" />
            3-Week Revision Schedule
          </div>
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((dk) => {
              const due = revisions.filter((r) => r.status === 'scheduled' && r.dueDate === dk);
              const isNow = dk === todayKey;
              return (
                <div
                  key={dk}
                  className={`min-h-[76px] rounded-lg border p-2 text-[11px] ${
                    isNow
                      ? 'border-vault-accent bg-vault-accentSoft'
                      : 'border-vault-border bg-vault-bg/60'
                  }`}
                >
                  <div className={`font-mono ${isNow ? 'font-semibold text-vault-accent' : 'text-vault-textDim'}`}>
                    {dk.slice(5)}
                  </div>
                  <div className="mt-1 space-y-1">
                    {due.slice(0, 2).map((r) => (
                      <div key={r.id} className="truncate rounded bg-vault-card px-1.5 py-0.5 text-[10px] text-vault-text">
                        {probMap.get(r.problemId)?.title || 'Problem'}
                      </div>
                    ))}
                    {due.length > 2 && <div className="text-[10px] text-vault-textDim">+{due.length - 2} more</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'recall' && (
        <div className="vault-card p-5">
          {stats.topicRecall.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="No recall history yet"
              description="Complete at least one revision review to see topic-wise recall performance."
            />
          ) : (
            <div className="space-y-3">
              {stats.topicRecall.map((row) => (
                <div key={row.topic} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-vault-text">{row.topic}</span>
                    <span className="font-mono text-vault-textMuted">
                      {row.successRate}% ({row.reviews} reviews)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-vault-bg">
                    <div
                      className={`h-full rounded-full ${
                        row.successRate >= 75 ? 'bg-emerald-500' : row.successRate >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${row.successRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
