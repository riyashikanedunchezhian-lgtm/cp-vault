import type { Problem, Revision, RevisionRating } from '@/types';
import { DEFAULT_REVISION_INTERVALS } from '@/utils/constants';
import { addDaysToDateKey, diffDaysBetweenKeys, toLocalDateKey } from '@/utils/date';
import { createUid } from '@/utils/id';

/**
 * Computes the next spaced repetition state given a user's recall rating.
 * Timezone-safe: operates on YYYY-MM-DD local date keys.
 */
export function calculateNextRevision(
  current: Revision,
  rating: RevisionRating,
  todayKey = toLocalDateKey()
): Revision {
  const intervals =
    current.customIntervals && current.customIntervals.length > 0
      ? current.customIntervals
      : DEFAULT_REVISION_INTERVALS;

  const prevDays = current.intervalDays;
  let nextIndex = current.intervalIndex;
  let nextDays = prevDays;
  let nextEase = current.easeFactor || 2.5;
  let nextStreak = current.streak;
  let successCount = current.successCount;
  let lapseCount = current.lapseCount;

  switch (rating) {
    case 'easy': {
      nextIndex = Math.min(intervals.length - 1, current.intervalIndex + 1);
      if (current.intervalIndex >= intervals.length - 1) {
        nextDays = Math.max(intervals[intervals.length - 1], Math.round(prevDays * nextEase));
      } else {
        nextDays = intervals[nextIndex];
      }
      nextEase = Math.min(3.2, Number((nextEase + 0.15).toFixed(2)));
      nextStreak += 1;
      successCount += 1;
      break;
    }
    case 'hard': {
      // Keep steady or modest increase
      nextIndex = Math.min(intervals.length - 1, current.intervalIndex);
      nextDays = Math.max(1, Math.round(prevDays * 1.2));
      nextEase = Math.max(1.3, Number((nextEase - 0.1).toFixed(2)));
      nextStreak += 1;
      successCount += 1;
      break;
    }
    case 'hints': {
      // Step back one interval to reinforce recall
      nextIndex = Math.max(0, current.intervalIndex - 1);
      nextDays = intervals[nextIndex] || 1;
      nextEase = Math.max(1.3, Number((nextEase - 0.2).toFixed(2)));
      nextStreak = 0;
      lapseCount += 1;
      break;
    }
    case 'forgot': {
      // Reset to first interval (typically 1 day)
      nextIndex = 0;
      nextDays = intervals[0] || 1;
      nextEase = Math.max(1.3, Number((nextEase - 0.3).toFixed(2)));
      nextStreak = 0;
      lapseCount += 1;
      break;
    }
  }

  const nowIso = new Date().toISOString();
  const dueDate = addDaysToDateKey(todayKey, nextDays);

  return {
    ...current,
    intervalIndex: nextIndex,
    intervalDays: nextDays,
    dueDate,
    lastReviewedAt: nowIso,
    reviewCount: current.reviewCount + 1,
    streak: nextStreak,
    successCount,
    lapseCount,
    easeFactor: nextEase,
    lastRating: rating,
    status: 'scheduled',
    history: [
      ...current.history,
      {
        date: nowIso,
        rating,
        previousIntervalDays: prevDays,
        nextIntervalDays: nextDays,
      },
    ],
    updatedAt: nowIso,
  };
}

export function createInitialRevision(
  problemId: string,
  options: {
    customIntervals?: number[];
    initialDueDate?: string;
    startDaysFromNow?: number;
  } = {}
): Revision {
  const intervals =
    options.customIntervals && options.customIntervals.length > 0
      ? [...options.customIntervals]
      : [...DEFAULT_REVISION_INTERVALS];
  const nowIso = new Date().toISOString();
  const todayKey = toLocalDateKey();
  const startDays = options.startDaysFromNow ?? 0;
  const dueDate = options.initialDueDate ?? addDaysToDateKey(todayKey, startDays);

  return {
    id: createUid('rev'),
    problemId,
    intervalIndex: 0,
    intervalDays: intervals[0] || 1,
    dueDate,
    reviewCount: 0,
    streak: 0,
    successCount: 0,
    lapseCount: 0,
    easeFactor: 2.5,
    status: 'scheduled',
    customIntervals: intervals,
    history: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface RevisionQueueBuckets {
  overdue: Revision[];
  today: Revision[];
  upcoming: Revision[];
  totalDue: number;
}

export function bucketRevisions(revisions: Revision[], todayKey = toLocalDateKey()): RevisionQueueBuckets {
  const active = revisions.filter((r) => r.status === 'scheduled');
  const overdue: Revision[] = [];
  const today: Revision[] = [];
  const upcoming: Revision[] = [];

  for (const rev of active) {
    const diff = diffDaysBetweenKeys(todayKey, rev.dueDate);
    if (diff < 0) overdue.push(rev);
    else if (diff === 0) today.push(rev);
    else upcoming.push(rev);
  }

  overdue.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  upcoming.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return {
    overdue,
    today,
    upcoming,
    totalDue: overdue.length + today.length,
  };
}

export function computeRevisionStats(revisions: Revision[], problems: Problem[]): {
  totalReviews: number;
  successRate: number;
  bestStreak: number;
  topicRecall: Array<{ topic: string; successRate: number; reviews: number }>;
} {
  let totalReviews = 0;
  let totalSuccess = 0;
  let bestStreak = 0;

  const probMap = new Map(problems.map((p) => [p.id, p]));
  const topicBuckets = new Map<string, { success: number; total: number }>();

  for (const r of revisions) {
    totalReviews += r.reviewCount;
    totalSuccess += r.successCount;
    if (r.streak > bestStreak) bestStreak = r.streak;

    const prob = probMap.get(r.problemId);
    if (prob && r.reviewCount > 0) {
      for (const tag of prob.tags) {
        const cur = topicBuckets.get(tag) || { success: 0, total: 0 };
        cur.success += r.successCount;
        cur.total += r.reviewCount;
        topicBuckets.set(tag, cur);
      }
    }
  }

  const topicRecall = Array.from(topicBuckets.entries())
    .map(([topic, { success, total }]) => ({
      topic,
      reviews: total,
      successRate: total > 0 ? Math.round((success / total) * 100) : 0,
    }))
    .sort((a, b) => a.successRate - b.successRate);

  return {
    totalReviews,
    successRate: totalReviews > 0 ? Math.round((totalSuccess / totalReviews) * 100) : 0,
    bestStreak,
    topicRecall,
  };
}
