import { beforeEach, describe, expect, it } from 'vitest';
import { CPVaultDatabase } from '@/database/db';
import {
  addProblem,
  createCollection,
  deleteCollection,
  deleteProblem,
  filterAndSortProblems,
  getOrCreateNote,
  pickRandomUnsolved,
  saveNote,
  updateProblem,
} from '@/services/problems';

describe('Problem, Collection & Note Persistence', () => {
  let testDb: CPVaultDatabase;

  beforeEach(async () => {
    testDb = new CPVaultDatabase(`TestVault_${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  it('adds a problem and prevents duplicates across URL variations', async () => {
    const first = await addProblem(
      {
        title: 'Two Sum',
        url: 'https://leetcode.com/problems/two-sum/',
        difficulty: 'Easy',
        tags: ['Arrays', 'Hashing'],
      },
      testDb
    );
    expect(first.duplicate).toBe(false);

    const dup = await addProblem(
      {
        title: 'Two Sum Duplicate',
        url: 'https://leetcode.com/problems/two-sum/description/?envType=daily',
      },
      testDb
    );
    expect(dup.duplicate).toBe(true);
    expect(dup.problem.id).toBe(first.problem.id);
    expect(await testDb.problems.count()).toBe(1);
  });

  it('persists notes and cascades deletion cleanly', async () => {
    const { problem } = await addProblem(
      { title: 'Climbing Stairs', url: 'https://leetcode.com/problems/climbing-stairs/', difficulty: 'Easy' },
      testDb
    );
    const note = await getOrCreateNote(problem.id, testDb);
    await saveNote({ ...note, intuition: 'Fibonacci DP recurrence' }, testDb);

    const reloaded = await testDb.notes.where('problemId').equals(problem.id).first();
    expect(reloaded?.intuition).toBe('Fibonacci DP recurrence');

    await deleteProblem(problem.id, testDb);
    expect(await testDb.problems.count()).toBe(0);
    expect(await testDb.notes.count()).toBe(0);
  });

  it('handles nested collection creation and safe deletion', async () => {
    const parent = await createCollection({ name: 'Graphs', color: '#8B5CF6' }, testDb);
    const child = await createCollection({ name: 'Shortest Paths', color: '#22D3EE', parentId: parent.id }, testDb);
    const { problem } = await addProblem(
      { title: 'Network Delay Time', url: 'https://leetcode.com/problems/network-delay-time/', collectionIds: [parent.id] },
      testDb
    );

    await deleteCollection(parent.id, testDb);
    const updatedChild = await testDb.collections.get(child.id);
    const updatedProb = await testDb.problems.get(problem.id);
    expect(updatedChild?.parentId).toBeNull();
    expect(updatedProb?.collectionIds).toEqual([]);
  });

  it('filters, sorts, and picks random unsolved problems', async () => {
    const a = await addProblem(
      { title: 'Alpha', url: 'https://leetcode.com/problems/alpha/', status: 'solved', priority: 'low', tags: ['DP'] },
      testDb
    );
    await addProblem(
      { title: 'Beta', url: 'https://codeforces.com/problemset/problem/1900/B', status: 'todo', priority: 'critical', rating: 1500, tags: ['Greedy'] },
      testDb
    );

    const all = await testDb.problems.toArray();
    const filtered = filterAndSortProblems(all, { platform: 'codeforces', tag: 'Greedy' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Beta');

    const solvedAtCheck = await updateProblem(a.problem.id, { status: 'solved' }, testDb);
    expect(solvedAtCheck?.solvedAt).toBeDefined();

    const random = pickRandomUnsolved(all);
    expect(random?.title).toBe('Beta');
  });
});
