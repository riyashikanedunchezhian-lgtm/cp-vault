import { beforeEach, describe, expect, it } from 'vitest';
import { CPVaultDatabase, runIntegrityCheck } from '@/database/db';
import { addProblem } from '@/services/problems';
import { computeStreak, computeSummaryCounts, computeTopicMastery, groupByDifficulty, groupByPlatform } from '@/analytics/engine';
import { exportBackupPayload, importBackupPayload, problemsToCsv, validateBackupPayload } from '@/storage/backup';

describe('Analytics & Topic Mastery', () => {
  it('computes honest counts and does not mark a topic Mastered after only 2 solved problems', () => {
    const now = new Date().toISOString();
    const problems = [
      {
        id: 'leetcode:a',
        platform: 'leetcode' as const,
        platformProblemId: 'a',
        title: 'A',
        url: 'https://leetcode.com/problems/a',
        difficulty: 'Easy',
        tags: ['Arrays'],
        status: 'solved' as const,
        priority: 'medium' as const,
        confidence: 5,
        collectionIds: [],
        prerequisiteIds: [],
        relatedIds: [],
        timeSpentMinutes: 10,
        dateBookmarked: now,
        updatedAt: now,
      },
      {
        id: 'codeforces:100a',
        platform: 'codeforces' as const,
        platformProblemId: '100a',
        title: '100A',
        url: 'https://codeforces.com/problemset/problem/100/A',
        difficulty: '1200',
        rating: 1200,
        tags: ['Arrays'],
        status: 'solved' as const,
        priority: 'high' as const,
        confidence: 5,
        collectionIds: [],
        prerequisiteIds: [],
        relatedIds: [],
        timeSpentMinutes: 20,
        dateBookmarked: now,
        updatedAt: now,
      },
    ];

    expect(computeSummaryCounts(problems).solved).toBe(2);
    expect(groupByPlatform(problems)).toHaveLength(2);
    expect(groupByDifficulty(problems)).toEqual([
      { name: 'Easy', value: 1 },
      { name: 'CF ≤1200', value: 1 },
    ]);

    const mastery = computeTopicMastery(
      [{ id: 't1', name: 'Arrays', category: 'Foundations', updatedAt: now }],
      problems,
      []
    );
    expect(mastery[0].masteryLevel).not.toBe('Mastered');
    expect(mastery[0].solved).toBe(2);
  });

  it('calculates current and longest streaks accurately', () => {
    const events = [
      { id: '1', type: 'problem_solved' as const, timestamp: '', dateKey: '2026-12-20' },
      { id: '2', type: 'problem_solved' as const, timestamp: '', dateKey: '2026-12-21' },
      { id: '3', type: 'problem_solved' as const, timestamp: '', dateKey: '2026-12-22' },
    ];
    const s = computeStreak(events, '2026-12-22');
    expect(s.currentStreak).toBe(3);
    expect(s.longestStreak).toBe(3);
  });
});

describe('Backup Import/Export & Integrity', () => {
  let dbA: CPVaultDatabase;
  let dbB: CPVaultDatabase;

  beforeEach(async () => {
    const suffix = Math.random().toString(36).slice(2);
    dbA = new CPVaultDatabase(`VaultA_${suffix}`);
    dbB = new CPVaultDatabase(`VaultB_${suffix}`);
    await dbA.open();
    await dbB.open();
  });

  it('exports valid JSON, rejects corrupted imports, and deduplicates on merge', async () => {
    await addProblem({ title: 'Two Sum', url: 'https://leetcode.com/problems/two-sum/', difficulty: 'Easy', tags: ['Arrays'] }, dbA);
    const payload = await exportBackupPayload(dbA);
    expect(validateBackupPayload(payload).valid).toBe(true);

    // Invalid backup rejected safely
    const badRes = await importBackupPayload({ foo: 'bar' }, { mode: 'merge' }, dbB);
    expect(badRes.success).toBe(false);
    expect(await dbB.problems.count()).toBe(0);

    // Valid import succeeds
    const good1 = await importBackupPayload(payload, { mode: 'merge' }, dbB);
    expect(good1.success).toBe(true);
    expect(good1.stats?.problemsAdded).toBe(1);

    // Re-importing skips duplicate
    const good2 = await importBackupPayload(payload, { mode: 'merge' }, dbB);
    expect(good2.stats?.problemsAdded).toBe(0);
    expect(good2.stats?.problemsSkipped).toBe(1);

    // CSV export contains header & row
    const csv = problemsToCsv(await dbB.problems.toArray());
    expect(csv).toContain('Two Sum');

    // Integrity check passes
    const check = await runIntegrityCheck(dbB);
    expect(check.ok).toBe(true);
  });
});
