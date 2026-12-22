import type {
  ActivityEvent,
  FocusSession,
  Problem,
  Revision,
  StudyTask,
  Topic,
} from '@/types';
import { addDaysToDateKey, getLastNDaysKeys, toLocalDateKey } from '@/utils/date';

export type DateRangeKey = '7d' | '30d' | '90d' | '180d' | 'all' | 'custom';

export interface DateRangeFilter {
  key: DateRangeKey;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
}

export function resolveDateRange(filter: DateRangeFilter, todayKey = toLocalDateKey()): { from: string | null; to: string } {
  if (filter.key === 'all') return { from: null, to: todayKey };
  if (filter.key === 'custom') return { from: filter.from || null, to: filter.to || todayKey };
  const daysMap: Record<Exclude<DateRangeKey, 'all' | 'custom'>, number> = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '180d': 180,
  };
  return {
    from: addDaysToDateKey(todayKey, -(daysMap[filter.key] - 1)),
    to: todayKey,
  };
}

export function filterByDateKey<T>(items: T[], getDateKey: (item: T) => string | undefined, range: DateRangeFilter): T[] {
  const { from, to } = resolveDateRange(range);
  return items.filter((item) => {
    const dk = getDateKey(item);
    if (!dk) return range.key === 'all';
    if (from && dk < from) return false;
    if (dk > to) return false;
    return true;
  });
}

export function toDateKeyFromIso(iso?: string): string | undefined {
  if (!iso) return undefined;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return undefined;
  return toLocalDateKey(dt);
}

export function computeSummaryCounts(problems: Problem[]) {
  let solved = 0;
  let attempted = 0;
  let pending = 0;
  let revisit = 0;
  let abandoned = 0;
  for (const p of problems) {
    if (p.status === 'solved') solved++;
    else if (p.status === 'attempted') attempted++;
    else if (p.status === 'revisit') revisit++;
    else if (p.status === 'abandoned') abandoned++;
    else pending++;
  }
  return {
    total: problems.length,
    solved,
    attempted,
    pending,
    revisit,
    abandoned,
    solveRate: problems.length > 0 ? Math.round((solved / problems.length) * 100) : 0,
  };
}

export function groupByPlatform(problems: Problem[]) {
  const counts = new Map<string, { platform: string; total: number; solved: number }>();
  for (const p of problems) {
    const label = p.platform === 'leetcode' ? 'LeetCode' : p.platform === 'codeforces' ? 'Codeforces' : 'Other';
    const cur = counts.get(label) || { platform: label, total: 0, solved: 0 };
    cur.total += 1;
    if (p.status === 'solved') cur.solved += 1;
    counts.set(label, cur);
  }
  return Array.from(counts.values());
}

export function groupByDifficulty(problems: Problem[]) {
  const order = ['Easy', 'Medium', 'Hard', 'CF ≤1200', 'CF 1300-1600', 'CF 1700+', 'Unrated'];
  const counts = new Map<string, number>();

  for (const p of problems) {
    let bucket = p.difficulty || 'Unrated';
    if (p.platform === 'codeforces' && typeof p.rating === 'number') {
      if (p.rating <= 1200) bucket = 'CF ≤1200';
      else if (p.rating <= 1600) bucket = 'CF 1300-1600';
      else bucket = 'CF 1700+';
    }
    counts.set(bucket, (counts.get(bucket) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => {
      const ia = order.indexOf(a.name);
      const ib = order.indexOf(b.name);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
}

export interface TopicMasteryRow {
  topicId: string;
  topic: string;
  category: string;
  isCustom: boolean;
  total: number;
  solved: number;
  attempted: number;
  pending: number;
  revisionDue: number;
  avgConfidence: number;
  lastActivity?: string;
  masteryScore: number; // 0..100 transparent calculated score (or manual override)
  masteryLevel: 'Not Started' | 'Novice' | 'Developing' | 'Proficient' | 'Mastered';
  isManualOverride: boolean;
}

/**
 * Transparent topic mastery calculation:
 * - Never claims "Mastered" after only 1-2 problems.
 * - Score components (capped):
 *   1. Solve volume (up to 40 pts): min(40, solved * 4) — requires 10+ solved problems for full volume credit
 *   2. Completion ratio (up to 20 pts): (solved / total) * 20
 *   3. Average confidence rating (up to 25 pts): (avgConfidence / 5) * 25
 *   4. Revision retention bonus (up to 15 pts): min(15, revisionSuccessRate * 0.15)
 */
export function computeTopicMastery(
  topics: Topic[],
  problems: Problem[],
  revisions: Revision[],
  todayKey = toLocalDateKey()
): TopicMasteryRow[] {
  const revByProblem = new Map<string, Revision[]>();
  for (const r of revisions) {
    const arr = revByProblem.get(r.problemId) || [];
    arr.push(r);
    revByProblem.set(r.problemId, arr);
  }

  const normalize = (s: string) => s.trim().toLowerCase();

  return topics.map((t) => {
    const key = normalize(t.name);
    const matching = problems.filter((p) => p.tags.some((tag) => normalize(tag) === key));

    let solved = 0;
    let attempted = 0;
    let pending = 0;
    let revisionDue = 0;
    let confidenceSum = 0;
    let confidenceCount = 0;
    let lastActivity: string | undefined;
    let revTotal = 0;
    let revSuccess = 0;

    for (const p of matching) {
      if (p.status === 'solved') solved++;
      else if (p.status === 'attempted') attempted++;
      else pending++;

      if (p.confidence > 0) {
        confidenceSum += p.confidence;
        confidenceCount++;
      }

      const ts = p.solvedAt || p.updatedAt || p.dateBookmarked;
      if (ts && (!lastActivity || ts > lastActivity)) lastActivity = ts;

      const revs = revByProblem.get(p.id) || [];
      for (const r of revs) {
        if (r.status === 'scheduled' && r.dueDate <= todayKey) revisionDue++;
        revTotal += r.reviewCount;
        revSuccess += r.successCount;
      }
    }

    const avgConfidence =
      t.manualConfidence !== undefined
        ? t.manualConfidence
        : confidenceCount > 0
        ? Number((confidenceSum / confidenceCount).toFixed(1))
        : 0;

    const volumeScore = Math.min(40, solved * 4);
    const ratioScore = matching.length > 0 ? (solved / matching.length) * 20 : 0;
    const confScore = (avgConfidence / 5) * 25;
    const retentionScore = revTotal > 0 ? (revSuccess / revTotal) * 15 : 0;

    const computedScore = matching.length === 0 ? 0 : Math.round(volumeScore + ratioScore + confScore + retentionScore);
    const isManualOverride = typeof t.manualMasteryOverride === 'number';
    const masteryScore = isManualOverride
      ? Math.max(0, Math.min(100, t.manualMasteryOverride!))
      : Math.max(0, Math.min(100, computedScore));

    let masteryLevel: TopicMasteryRow['masteryLevel'] = 'Not Started';
    if (matching.length > 0 || isManualOverride) {
      if (masteryScore >= 85 && (isManualOverride || solved >= 8)) masteryLevel = 'Mastered';
      else if (masteryScore >= 65) masteryLevel = 'Proficient';
      else if (masteryScore >= 35) masteryLevel = 'Developing';
      else masteryLevel = 'Novice';
    }

    return {
      topicId: t.id,
      topic: t.name,
      category: t.category,
      isCustom: Boolean(t.isCustom),
      total: matching.length,
      solved,
      attempted,
      pending,
      revisionDue,
      avgConfidence,
      lastActivity,
      masteryScore,
      masteryLevel,
      isManualOverride,
    };
  });
}

export function buildActivitySeries(
  events: ActivityEvent[],
  days = 14,
  todayKey = toLocalDateKey()
): Array<{ date: string; label: string; solved: number; added: number; revisions: number; total: number }> {
  const keys = getLastNDaysKeys(days, todayKey);
  const map = new Map<string, { solved: number; added: number; revisions: number; total: number }>();
  for (const k of keys) map.set(k, { solved: 0, added: 0, revisions: 0, total: 0 });

  for (const e of events) {
    const bucket = map.get(e.dateKey);
    if (!bucket) continue;
    bucket.total += 1;
    if (e.type === 'problem_solved') bucket.solved += 1;
    if (e.type === 'bookmark_added') bucket.added += 1;
    if (e.type === 'revision_completed') bucket.revisions += 1;
  }

  return keys.map((k) => {
    const b = map.get(k)!;
    const [, m, d] = k.split('-');
    return {
      date: k,
      label: `${Number(m)}/${Number(d)}`,
      ...b,
    };
  });
}

export function computeStreak(events: ActivityEvent[], todayKey = toLocalDateKey()): {
  currentStreak: number;
  longestStreak: number;
  activeDays: Set<string>;
} {
  const activeDays = new Set<string>(events.map((e) => e.dateKey));
  const sorted = Array.from(activeDays).sort();
  if (sorted.length === 0) return { currentStreak: 0, longestStreak: 0, activeDays };

  let currentStreak = 0;
  let cursor = activeDays.has(todayKey) ? todayKey : addDaysToDateKey(todayKey, -1);
  while (activeDays.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (addDaysToDateKey(sorted[i - 1], 1) === sorted[i]) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 1;
    }
  }

  return { currentStreak, longestStreak, activeDays };
}

export function computeFocusAnalytics(sessions: FocusSession[]) {
  const totalSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const byTopic = new Map<string, number>();
  const byDate = new Map<string, number>();

  for (const s of sessions) {
    const topic = s.topic || 'General';
    byTopic.set(topic, (byTopic.get(topic) || 0) + Math.round(s.durationSeconds / 60));
    byDate.set(s.dateKey, (byDate.get(s.dateKey) || 0) + Math.round(s.durationSeconds / 60));
  }

  return {
    totalMinutes: Math.round(totalSeconds / 60),
    sessionCount: sessions.length,
    byTopic: Array.from(byTopic.entries())
      .map(([topic, minutes]) => ({ topic, minutes }))
      .sort((a, b) => b.minutes - a.minutes),
    byDate,
  };
}

export function computeGoalCompletion(tasks: StudyTask[]) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  return {
    total,
    completed,
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}
