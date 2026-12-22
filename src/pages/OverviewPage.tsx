import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  RotateCcw,
  Shuffle,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActivityEvent, FocusSession, PageRoute, Problem, Revision, StudyTask } from '@/types';
import { buildActivitySeries, computeStreak, computeSummaryCounts } from '@/analytics/engine';
import { bucketRevisions } from '@/revision/engine';
import { formatMinutesHuman, formatRelativeDateKey, formatShortDate, toLocalDateKey } from '@/utils/date';
import { DifficultyBadge, PlatformBadge, StatusBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface OverviewPageProps {
  problems: Problem[];
  revisions: Revision[];
  events: ActivityEvent[];
  focusSessions: FocusSession[];
  studyTasks: StudyTask[];
  dailyGoalProblems: number;
  dailyFocusGoal: number;
  onNavigate: (page: PageRoute, problemId?: string) => void;
  onQuickAdd: () => void;
  onRandomUnsolved: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  problems,
  revisions,
  events,
  focusSessions,
  studyTasks,
  dailyGoalProblems,
  dailyFocusGoal,
  onNavigate,
  onQuickAdd,
  onRandomUnsolved,
}) => {
  const todayKey = toLocalDateKey();
  const counts = useMemo(() => computeSummaryCounts(problems), [problems]);
  const revBuckets = useMemo(() => bucketRevisions(revisions, todayKey), [revisions, todayKey]);
  const streak = useMemo(() => computeStreak(events, todayKey), [events, todayKey]);
  const activitySeries = useMemo(() => buildActivitySeries(events, 14, todayKey), [events, todayKey]);

  const todaySolved = useMemo(
    () => events.filter((e) => e.type === 'problem_solved' && e.dateKey === todayKey).length,
    [events, todayKey]
  );

  const todayFocusMinutes = useMemo(
    () =>
      Math.round(
        focusSessions
          .filter((s) => s.dateKey === todayKey)
          .reduce((sum, s) => sum + s.durationSeconds, 0) / 60
      ),
    [focusSessions, todayKey]
  );

  const todayTasks = useMemo(
    () => studyTasks.filter((t) => t.scheduledDate === todayKey),
    [studyTasks, todayKey]
  );

  const recentProblems = useMemo(
    () => [...problems].sort((a, b) => b.dateBookmarked.localeCompare(a.dateBookmarked)).slice(0, 6),
    [problems]
  );

  const dueList = useMemo(() => {
    const pMap = new Map(problems.map((p) => [p.id, p]));
    return [...revBuckets.overdue, ...revBuckets.today]
      .slice(0, 5)
      .map((r) => ({ revision: r, problem: pMap.get(r.problemId) }))
      .filter((x) => Boolean(x.problem));
  }, [revBuckets, problems]);

  const hasActivity = activitySeries.some((d) => d.total > 0);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Workspace Overview</h1>
          <p className="mt-1 text-xs text-vault-textMuted">
            Master Problems. Track Progress. Think Better.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onRandomUnsolved} className="vault-btn-secondary text-xs">
            <Shuffle className="h-3.5 w-3.5 text-cyan-400" />
            Random Unsolved
          </button>
          <button type="button" onClick={onQuickAdd} className="vault-btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" />
            Add Problem
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="vault-card p-4">
          <div className="flex items-center justify-between text-xs text-vault-textMuted">
            <span>Total Problems</span>
            <Bookmark className="h-4 w-4 text-vault-accent" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-vault-text">{counts.total}</div>
          <div className="mt-1 text-[11px] text-vault-textDim">
            {counts.pending} todo · {counts.attempted} attempted
          </div>
        </div>

        <div className="vault-card p-4">
          <div className="flex items-center justify-between text-xs text-vault-textMuted">
            <span>Solved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-vault-text">{counts.solved}</div>
          <div className="mt-1 text-[11px] text-emerald-400">
            {counts.total > 0 ? `${counts.solveRate}% completion` : 'No problems yet'}
          </div>
        </div>

        <div className="vault-card p-4">
          <div className="flex items-center justify-between text-xs text-vault-textMuted">
            <span>Revisions Due</span>
            <RotateCcw className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-vault-text">{revBuckets.totalDue}</div>
          <div className="mt-1 text-[11px] text-vault-textDim">
            {revBuckets.overdue.length} overdue · {revBuckets.today.length} today
          </div>
        </div>

        <div className="vault-card p-4">
          <div className="flex items-center justify-between text-xs text-vault-textMuted">
            <span>Active Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-vault-text">{streak.currentStreak}d</div>
          <div className="mt-1 text-[11px] text-vault-textDim">
            Best: {streak.longestStreak}d · {formatMinutesHuman(todayFocusMinutes)} today
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* 14-day activity chart */}
        <div className="vault-card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-vault-text">14-Day Activity</h2>
              <p className="text-xs text-vault-textDim">Problems solved, bookmarked, and revised</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="vault-btn-ghost text-xs text-vault-accent"
            >
              Analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {hasActivity ? (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activitySeries}>
                  <defs>
                    <linearGradient id="ovSolved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ovRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#262B36" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#10131A',
                      border: '1px solid #262B36',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                  />
                  <Area type="monotone" dataKey="solved" name="Solved" stroke="#8B5CF6" strokeWidth={2} fill="url(#ovSolved)" />
                  <Area type="monotone" dataKey="revisions" name="Revisions" stroke="#22D3EE" strokeWidth={2} fill="url(#ovRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No activity recorded yet"
              description="Bookmark problems, solve them, or complete a revision session to populate your real activity chart."
              actionLabel="Add First Problem"
              onAction={onQuickAdd}
            />
          )}
        </div>

        {/* Daily Goals & Focus */}
        <div className="vault-card flex flex-col justify-between p-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-vault-text">Today's Goals</h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs text-vault-accent hover:underline"
              >
                Planner
              </button>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-vault-textMuted">Problems Solved</span>
                <span className="font-mono text-vault-text">
                  {todaySolved} / {dailyGoalProblems}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-vault-bg">
                <div
                  className="h-full rounded-full bg-violet-500 transition-all"
                  style={{ width: `${Math.min(100, (todaySolved / Math.max(1, dailyGoalProblems)) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-vault-textMuted">Focus Time</span>
                <span className="font-mono text-vault-text">
                  {todayFocusMinutes}m / {dailyFocusGoal}m
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-vault-bg">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all"
                  style={{ width: `${Math.min(100, (todayFocusMinutes / Math.max(1, dailyFocusGoal)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="pt-2">
              <div className="mb-2 text-xs font-medium text-vault-textMuted">Planned Tasks Today</div>
              {todayTasks.length === 0 ? (
                <p className="rounded-lg border border-dashed border-vault-border px-3 py-3 text-xs text-vault-textDim">
                  No tasks scheduled for today.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {todayTasks.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center gap-2 rounded-lg border border-vault-border bg-vault-bg/60 px-2.5 py-1.5 text-xs"
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${t.completed ? 'text-emerald-400' : 'text-vault-textDim'}`}
                      />
                      <span className={t.completed ? 'line-through text-vault-textDim' : 'text-vault-text truncate'}>
                        {t.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('focus')}
            className="vault-btn-secondary mt-5 w-full text-xs"
          >
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            Launch Focus Session
          </button>
        </div>
      </div>

      {/* Bottom Split: Recently Bookmarked + Revision Queue */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="vault-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-vault-text">Recently Bookmarked</h2>
            <button
              type="button"
              onClick={() => onNavigate('problems')}
              className="text-xs text-vault-accent hover:underline"
            >
              View all
            </button>
          </div>
          {recentProblems.length === 0 ? (
            <EmptyState
              icon={Target}
              title="Your vault is empty"
              description="Save problems directly from LeetCode or Codeforces using the floating widget, or add one manually."
              actionLabel="Quick Add Problem"
              onAction={onQuickAdd}
            />
          ) : (
            <div className="divide-y divide-vault-borderSubtle">
              {recentProblems.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onNavigate('problem-detail', p.id)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-vault-cardHover/50 px-2 rounded-lg"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PlatformBadge platform={p.platform} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-vault-text">{p.title}</div>
                      <div className="truncate text-[11px] text-vault-textDim">
                        {formatShortDate(p.dateBookmarked)}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <DifficultyBadge difficulty={p.difficulty} rating={p.rating} />
                    <StatusBadge status={p.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="vault-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-vault-text">Due for Revision</h2>
            <button
              type="button"
              onClick={() => onNavigate('revisions')}
              className="text-xs text-vault-accent hover:underline"
            >
              Open queue
            </button>
          </div>
          {dueList.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="All caught up"
              description="Schedule solved or tricky problems into your spaced repetition queue to strengthen long-term recall."
              actionLabel="Go to Revision Queue"
              onAction={() => onNavigate('revisions')}
            />
          ) : (
            <div className="divide-y divide-vault-borderSubtle">
              {dueList.map(({ revision, problem }) => (
                <button
                  key={revision.id}
                  type="button"
                  onClick={() => onNavigate('revisions')}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-vault-cardHover/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PlatformBadge platform={problem!.platform} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-vault-text">{problem!.title}</div>
                      <div className="text-[11px] text-vault-textDim">
                        Interval: {revision.intervalDays}d · Streak: {revision.streak}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                      revision.dueDate < todayKey
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-cyan-500/15 text-cyan-400'
                    }`}
                  >
                    {formatRelativeDateKey(revision.dueDate, todayKey)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
