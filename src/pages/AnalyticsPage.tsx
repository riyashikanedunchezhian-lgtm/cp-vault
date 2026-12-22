import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActivityEvent, Contest, FocusSession, Problem, Revision, StudyTask, Topic } from '@/types';
import {
  buildActivitySeries,
  computeFocusAnalytics,
  computeGoalCompletion,
  computeStreak,
  computeSummaryCounts,
  computeTopicMastery,
  filterByDateKey,
  groupByDifficulty,
  groupByPlatform,
  toDateKeyFromIso,
  type DateRangeKey,
} from '@/analytics/engine';
import { computeRevisionStats } from '@/revision/engine';
import { formatMinutesHuman } from '@/utils/date';
import { EmptyState } from '@/components/ui/EmptyState';

interface AnalyticsPageProps {
  problems: Problem[];
  revisions: Revision[];
  events: ActivityEvent[];
  focusSessions: FocusSession[];
  studyTasks: StudyTask[];
  topics: Topic[];
  contests: Contest[];
}

const PIE_COLORS = ['#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#F43F5E', '#6366F1'];

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  problems,
  revisions,
  events,
  focusSessions,
  studyTasks,
  topics,
  contests,
}) => {
  const [rangeKey, setRangeKey] = useState<DateRangeKey>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const range = useMemo(
    () => ({ key: rangeKey, from: customFrom || undefined, to: customTo || undefined }),
    [rangeKey, customFrom, customTo]
  );

  const filteredProblems = useMemo(
    () => filterByDateKey(problems, (p) => toDateKeyFromIso(p.dateBookmarked), range),
    [problems, range]
  );
  const filteredEvents = useMemo(() => filterByDateKey(events, (e) => e.dateKey, range), [events, range]);
  const filteredFocus = useMemo(() => filterByDateKey(focusSessions, (s) => s.dateKey, range), [focusSessions, range]);
  const filteredTasks = useMemo(() => filterByDateKey(studyTasks, (t) => t.scheduledDate, range), [studyTasks, range]);

  const counts = useMemo(() => computeSummaryCounts(filteredProblems), [filteredProblems]);
  const byPlatform = useMemo(() => groupByPlatform(filteredProblems), [filteredProblems]);
  const byDifficulty = useMemo(() => groupByDifficulty(filteredProblems), [filteredProblems]);
  const seriesDays = rangeKey === '7d' ? 7 : rangeKey === '90d' ? 90 : rangeKey === '180d' ? 180 : 30;
  const activitySeries = useMemo(() => buildActivitySeries(filteredEvents, seriesDays), [filteredEvents, seriesDays]);
  const streak = useMemo(() => computeStreak(events), [events]);
  const focusStats = useMemo(() => computeFocusAnalytics(filteredFocus), [filteredFocus]);
  const goalStats = useMemo(() => computeGoalCompletion(filteredTasks), [filteredTasks]);
  const revStats = useMemo(() => computeRevisionStats(revisions, problems), [revisions, problems]);
  const topTopics = useMemo(
    () => computeTopicMastery(topics, filteredProblems, revisions).filter((t) => t.total > 0).sort((a, b) => b.total - a.total).slice(0, 10),
    [topics, filteredProblems, revisions]
  );

  const contestRatings = useMemo(
    () =>
      contests
        .filter((c) => typeof c.ratingAfter === 'number')
        .sort((a, b) => (a.startTime || a.createdAt).localeCompare(b.startTime || b.createdAt))
        .map((c) => ({ name: c.name.slice(0, 18), rating: c.ratingAfter! })),
    [contests]
  );

  const empty = problems.length === 0 && events.length === 0 && focusSessions.length === 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Analytics Center</h1>
          <p className="text-xs text-vault-textMuted">100% real metrics calculated from your locally stored workspace.</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['7d', '7D'],
            ['30d', '30D'],
            ['90d', '90D'],
            ['180d', '6M'],
            ['all', 'All Time'],
            ['custom', 'Custom'],
          ] as Array<[DateRangeKey, string]>).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setRangeKey(k)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                rangeKey === k
                  ? 'border-vault-accent bg-vault-accentSoft text-vault-text'
                  : 'border-vault-border bg-vault-card text-vault-textMuted hover:text-vault-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {rangeKey === 'custom' && (
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="vault-input w-auto py-1 text-xs" />
          <span className="text-xs text-vault-textDim">to</span>
          <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="vault-input w-auto py-1 text-xs" />
        </div>
      )}

      {empty ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="CP Vault never displays fake statistics. Bookmark problems, log focus sessions, or complete revisions to see real charts here."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="vault-card p-4">
              <div className="text-xs text-vault-textMuted">Bookmarked</div>
              <div className="mt-1 text-2xl font-bold">{counts.total}</div>
            </div>
            <div className="vault-card p-4">
              <div className="text-xs text-vault-textMuted">Solved</div>
              <div className="mt-1 text-2xl font-bold text-emerald-400">{counts.solved}</div>
            </div>
            <div className="vault-card p-4">
              <div className="text-xs text-vault-textMuted">Revision Success</div>
              <div className="mt-1 text-2xl font-bold text-cyan-400">{revStats.totalReviews > 0 ? `${revStats.successRate}%` : '—'}</div>
            </div>
            <div className="vault-card p-4">
              <div className="text-xs text-vault-textMuted">Focus Time</div>
              <div className="mt-1 text-2xl font-bold text-amber-400">{formatMinutesHuman(focusStats.totalMinutes)}</div>
            </div>
            <div className="vault-card p-4">
              <div className="text-xs text-vault-textMuted">Goal Completion</div>
              <div className="mt-1 text-2xl font-bold text-vault-accent">{goalStats.total > 0 ? `${goalStats.percentage}%` : '—'}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="vault-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-vault-text">Activity Over Time</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activitySeries}>
                    <CartesianGrid stroke="#262B36" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} width={28} />
                    <Tooltip contentStyle={{ backgroundColor: '#10131A', border: '1px solid #262B36', borderRadius: 10, fontSize: 12 }} />
                    <Area type="monotone" dataKey="solved" name="Solved" stroke="#8B5CF6" fill="#8B5CF633" />
                    <Area type="monotone" dataKey="added" name="Added" stroke="#22D3EE" fill="#22D3EE22" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="vault-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-vault-text">Problems by Platform</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byPlatform}>
                    <CartesianGrid stroke="#262B36" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="platform" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} width={28} />
                    <Tooltip contentStyle={{ backgroundColor: '#10131A', border: '1px solid #262B36', borderRadius: 10, fontSize: 12 }} />
                    <Bar dataKey="total" name="Total" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="solved" name="Solved" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="vault-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-vault-text">Difficulty Distribution</h2>
              {byDifficulty.length === 0 ? (
                <p className="py-12 text-center text-xs text-vault-textDim">No problems in selected range.</p>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={byDifficulty} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={3}>
                        {byDifficulty.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#10131A', border: '1px solid #262B36', borderRadius: 10, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="vault-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-vault-text">Top Topics</h2>
              {topTopics.length === 0 ? (
                <p className="py-12 text-center text-xs text-vault-textDim">Tag problems to unlock topic charts.</p>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topTopics} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid stroke="#262B36" strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748B', fontSize: 10 }} />
                      <YAxis type="category" dataKey="topic" width={110} tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#10131A', border: '1px solid #262B36', borderRadius: 10, fontSize: 12 }} />
                      <Bar dataKey="total" name="Problems" fill="#22D3EE" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {contestRatings.length > 0 && (
            <div className="vault-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-vault-text">Contest Rating History</h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={contestRatings}>
                    <CartesianGrid stroke="#262B36" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 10 }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: '#64748B', fontSize: 10 }} width={40} />
                    <Tooltip contentStyle={{ backgroundColor: '#10131A', border: '1px solid #262B36', borderRadius: 10, fontSize: 12 }} />
                    <Area type="monotone" dataKey="rating" name="Rating" stroke="#F59E0B" fill="#F59E0B22" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="vault-card p-5">
            <div className="flex items-center justify-between text-xs text-vault-textMuted">
              <span>Current Streak: <strong className="text-vault-text">{streak.currentStreak} days</strong></span>
              <span>Longest Streak: <strong className="text-vault-text">{streak.longestStreak} days</strong></span>
              <span>Active Days Logged: <strong className="text-vault-text">{streak.activeDays.size}</strong></span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
