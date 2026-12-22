import { describe, expect, it } from 'vitest';
import { addDaysToDateKey, diffDaysBetweenKeys, parseLocalDateKey, toLocalDateKey } from '@/utils/date';
import { bucketRevisions, calculateNextRevision, createInitialRevision } from '@/revision/engine';

describe('Timezone-safe Date Calculations', () => {
  it('adds and diffs local date keys accurately across month boundaries', () => {
    const next = addDaysToDateKey('2026-01-30', 3);
    expect(next).toBe('2026-02-02');
    expect(diffDaysBetweenKeys('2026-01-30', '2026-02-02')).toBe(3);
    expect(toLocalDateKey(parseLocalDateKey('2026-12-22'))).toBe('2026-12-22');
  });
});

describe('Spaced Repetition Revision Engine', () => {
  it('advances intervals on easy recall and resets on forgot', () => {
    const base = createInitialRevision('leetcode:two-sum', { initialDueDate: '2026-12-22' });
    const r1 = calculateNextRevision(base, 'easy', '2026-12-22');
    expect(r1.intervalDays).toBe(3);
    expect(r1.dueDate).toBe('2026-12-25');
    expect(r1.streak).toBe(1);
    expect(r1.successCount).toBe(1);

    const r2 = calculateNextRevision(r1, 'easy', '2026-12-25');
    expect(r2.intervalDays).toBe(7);
    expect(r2.dueDate).toBe('2027-01-01');
    expect(r2.streak).toBe(2);

    const r3 = calculateNextRevision(r2, 'forgot', '2027-01-01');
    expect(r3.intervalDays).toBe(1);
    expect(r3.dueDate).toBe('2027-01-02');
    expect(r3.streak).toBe(0);
    expect(r3.lapseCount).toBe(1);
  });

  it('buckets revisions into overdue, today, and upcoming', () => {
    const overdue = createInitialRevision('p1', { initialDueDate: '2026-12-20' });
    const today = createInitialRevision('p2', { initialDueDate: '2026-12-22' });
    const upcoming = createInitialRevision('p3', { initialDueDate: '2026-12-28' });

    const buckets = bucketRevisions([overdue, today, upcoming], '2026-12-22');
    expect(buckets.overdue).toHaveLength(1);
    expect(buckets.today).toHaveLength(1);
    expect(buckets.upcoming).toHaveLength(1);
    expect(buckets.totalDue).toBe(2);
  });
});
