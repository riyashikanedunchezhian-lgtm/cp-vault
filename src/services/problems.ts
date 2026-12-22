import type {
  ActivityEvent,
  Collection,
  Note,
  Platform,
  Priority,
  Problem,
  ProblemStatus,
  Solution,
} from '@/types';
import { db, type CPVaultDatabase } from '@/database/db';
import { createInitialRevision } from '@/revision/engine';
import { toLocalDateKey } from '@/utils/date';
import { createUid, generateProblemId, normalizeProblemUrl, parseProblemUrl } from '@/utils/id';

export async function logActivity(
  event: Omit<ActivityEvent, 'id' | 'timestamp' | 'dateKey'>,
  targetDb: CPVaultDatabase = db
): Promise<void> {
  const now = new Date();
  await targetDb.activityEvents.add({
    ...event,
    id: createUid('act'),
    timestamp: now.toISOString(),
    dateKey: toLocalDateKey(now),
  });
}

export interface AddProblemInput {
  platform?: Platform;
  platformProblemId?: string;
  title: string;
  url: string;
  difficulty?: string;
  rating?: number;
  tags?: string[];
  contestName?: string;
  contestId?: string;
  status?: ProblemStatus;
  priority?: Priority;
  collectionIds?: string[];
  addToRevision?: boolean;
}

export async function findDuplicateProblem(
  url: string,
  platform?: Platform,
  platformProblemId?: string,
  targetDb: CPVaultDatabase = db
): Promise<Problem | undefined> {
  const normalizedUrl = normalizeProblemUrl(url);
  if (platform && platformProblemId) {
    const id = generateProblemId(platform, platformProblemId);
    const byId = await targetDb.problems.get(id);
    if (byId) return byId;
  }
  const parsed = parseProblemUrl(normalizedUrl);
  if (parsed) {
    const id = generateProblemId(parsed.platform, parsed.platformProblemId);
    const byParsed = await targetDb.problems.get(id);
    if (byParsed) return byParsed;
  }
  return targetDb.problems.filter((p) => normalizeProblemUrl(p.url) === normalizedUrl).first();
}

export async function addProblem(
  input: AddProblemInput,
  targetDb: CPVaultDatabase = db
): Promise<{ problem: Problem; duplicate: boolean }> {
  const normalizedUrl = normalizeProblemUrl(input.url);
  const parsed = parseProblemUrl(normalizedUrl);
  const platform: Platform = input.platform || parsed?.platform || 'other';
  const platformProblemId =
    input.platformProblemId ||
    parsed?.platformProblemId ||
    input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) ||
    createUid('p');

  const existing = await findDuplicateProblem(normalizedUrl, platform, platformProblemId, targetDb);
  if (existing) {
    return { problem: existing, duplicate: true };
  }

  const now = new Date().toISOString();
  const id = generateProblemId(platform, platformProblemId);
  const status: ProblemStatus = input.status || 'todo';

  const problem: Problem = {
    id,
    platform,
    platformProblemId,
    title: input.title.trim() || platformProblemId,
    url: normalizedUrl,
    difficulty: input.difficulty || (input.rating ? String(input.rating) : 'Unrated'),
    rating: input.rating,
    tags: Array.from(new Set((input.tags || []).map((t) => t.trim()).filter(Boolean))),
    contestName: input.contestName,
    contestId: input.contestId || parsed?.contestId,
    status,
    priority: input.priority || 'medium',
    confidence: 0,
    collectionIds: input.collectionIds ? [...input.collectionIds] : [],
    prerequisiteIds: [],
    relatedIds: [],
    timeSpentMinutes: 0,
    dateBookmarked: now,
    lastVisitedAt: now,
    solvedAt: status === 'solved' ? now : undefined,
    updatedAt: now,
  };

  await targetDb.problems.add(problem);

  // Create empty note shell lazily or on demand; log activity
  await logActivity(
    {
      type: 'bookmark_added',
      problemId: problem.id,
      topic: problem.tags[0],
    },
    targetDb
  );

  if (status === 'solved') {
    await logActivity({ type: 'problem_solved', problemId: problem.id, topic: problem.tags[0] }, targetDb);
  }

  if (input.addToRevision) {
    await targetDb.revisions.add(createInitialRevision(problem.id));
  }

  return { problem, duplicate: false };
}

export async function updateProblem(
  id: string,
  patch: Partial<Problem>,
  targetDb: CPVaultDatabase = db
): Promise<Problem | undefined> {
  const existing = await targetDb.problems.get(id);
  if (!existing) return undefined;

  const now = new Date().toISOString();
  const nextStatus = patch.status ?? existing.status;
  const solvedAt =
    nextStatus === 'solved' && !existing.solvedAt ? now : patch.solvedAt !== undefined ? patch.solvedAt : existing.solvedAt;

  const updated: Problem = {
    ...existing,
    ...patch,
    id: existing.id, // never mutate PK
    solvedAt,
    updatedAt: now,
  };

  await targetDb.problems.put(updated);

  if (patch.status && patch.status !== existing.status) {
    await logActivity(
      {
        type: patch.status === 'solved' ? 'problem_solved' : 'status_changed',
        problemId: id,
        topic: updated.tags[0],
        meta: { from: existing.status, to: patch.status },
      },
      targetDb
    );
  }

  return updated;
}

export async function deleteProblem(id: string, targetDb: CPVaultDatabase = db): Promise<void> {
  await targetDb.transaction(
    'rw',
    [targetDb.problems, targetDb.notes, targetDb.solutions, targetDb.revisions, targetDb.studyTasks],
    async () => {
      await targetDb.problems.delete(id);
      await targetDb.notes.where('problemId').equals(id).delete();
      await targetDb.solutions.where('problemId').equals(id).delete();
      await targetDb.revisions.where('problemId').equals(id).delete();
      // Detach problemId from study tasks rather than losing task history
      const tasks = await targetDb.studyTasks.where('problemId').equals(id).toArray();
      for (const t of tasks) {
        await targetDb.studyTasks.update(t.id, { problemId: undefined });
      }
    }
  );
}

export async function bulkUpdateProblems(
  ids: string[],
  patch: { status?: ProblemStatus; priority?: Priority; addCollectionId?: string },
  targetDb: CPVaultDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.problems, async () => {
    for (const id of ids) {
      const p = await targetDb.problems.get(id);
      if (!p) continue;
      const collectionIds = patch.addCollectionId
        ? Array.from(new Set([...p.collectionIds, patch.addCollectionId]))
        : p.collectionIds;
      await targetDb.problems.update(id, {
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.priority ? { priority: patch.priority } : {}),
        ...(patch.status === 'solved' && !p.solvedAt ? { solvedAt: new Date().toISOString() } : {}),
        collectionIds,
        updatedAt: new Date().toISOString(),
      });
    }
  });
}

export async function getOrCreateNote(problemId: string, targetDb: CPVaultDatabase = db): Promise<Note> {
  const existing = await targetDb.notes.where('problemId').equals(problemId).first();
  if (existing) return existing;
  const note: Note = {
    id: createUid('note'),
    problemId,
    intuition: '',
    bruteForce: '',
    optimized: '',
    algorithm: '',
    dataStructures: '',
    timeComplexity: '',
    spaceComplexity: '',
    observations: '',
    edgeCases: '',
    mistakes: '',
    lessonsLearned: '',
    personalHints: '',
    markdownNotes: '',
    updatedAt: new Date().toISOString(),
  };
  await targetDb.notes.add(note);
  return note;
}

export async function saveNote(note: Note, targetDb: CPVaultDatabase = db): Promise<Note> {
  const updated: Note = { ...note, updatedAt: new Date().toISOString() };
  await targetDb.notes.put(updated);
  return updated;
}

export async function addSolution(
  solution: Omit<Solution, 'id' | 'createdAt' | 'updatedAt'>,
  targetDb: CPVaultDatabase = db
): Promise<Solution> {
  const now = new Date().toISOString();
  const record: Solution = {
    ...solution,
    id: createUid('sol'),
    createdAt: now,
    updatedAt: now,
  };
  await targetDb.solutions.add(record);
  return record;
}

export async function createCollection(
  input: { name: string; description?: string; color: string; parentId?: string | null },
  targetDb: CPVaultDatabase = db
): Promise<Collection> {
  const now = new Date().toISOString();
  const col: Collection = {
    id: createUid('col'),
    name: input.name.trim(),
    description: input.description?.trim(),
    color: input.color,
    parentId: input.parentId ?? null,
    isDefault: false,
    createdAt: now,
    updatedAt: now,
  };
  await targetDb.collections.add(col);
  return col;
}

export async function deleteCollection(id: string, targetDb: CPVaultDatabase = db): Promise<void> {
  await targetDb.transaction('rw', [targetDb.collections, targetDb.problems], async () => {
    await targetDb.collections.delete(id);
    // Re-parent children to root
    const children = await targetDb.collections.where('parentId').equals(id).toArray();
    for (const c of children) {
      await targetDb.collections.update(c.id, { parentId: null });
    }
    // Remove collectionId from problems
    const problems = await targetDb.problems.where('collectionIds').equals(id).toArray();
    for (const p of problems) {
      await targetDb.problems.update(p.id, {
        collectionIds: p.collectionIds.filter((cid) => cid !== id),
      });
    }
  });
}

export interface ProblemFilterOptions {
  search?: string;
  platform?: Platform | 'all';
  status?: ProblemStatus | 'all';
  priority?: Priority | 'all';
  difficulty?: string | 'all';
  collectionId?: string | 'all';
  tag?: string | 'all';
  sortBy?: 'dateBookmarked' | 'lastVisitedAt' | 'title' | 'priority' | 'rating' | 'confidence' | 'updatedAt';
  sortDir?: 'asc' | 'desc';
}

const PRIORITY_RANK: Record<Priority, number> = { low: 1, medium: 2, high: 3, critical: 4 };

export function filterAndSortProblems(problems: Problem[], opts: ProblemFilterOptions): Problem[] {
  const q = (opts.search || '').trim().toLowerCase();

  let list = problems.filter((p) => {
    if (opts.platform && opts.platform !== 'all' && p.platform !== opts.platform) return false;
    if (opts.status && opts.status !== 'all' && p.status !== opts.status) return false;
    if (opts.priority && opts.priority !== 'all' && p.priority !== opts.priority) return false;
    if (opts.difficulty && opts.difficulty !== 'all' && p.difficulty !== opts.difficulty) return false;
    if (opts.collectionId && opts.collectionId !== 'all' && !p.collectionIds.includes(opts.collectionId)) return false;
    if (opts.tag && opts.tag !== 'all' && !p.tags.some((t) => t.toLowerCase() === opts.tag!.toLowerCase())) return false;

    if (q) {
      const hay = `${p.title} ${p.platformProblemId} ${p.platform} ${p.difficulty} ${p.tags.join(' ')} ${p.contestName || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sortBy = opts.sortBy || 'dateBookmarked';
  const dir = opts.sortDir === 'asc' ? 1 : -1;

  list = [...list].sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title.localeCompare(b.title) * dir;
      case 'priority':
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * dir;
      case 'rating':
        return ((a.rating ?? 0) - (b.rating ?? 0)) * dir;
      case 'confidence':
        return (a.confidence - b.confidence) * dir;
      case 'lastVisitedAt':
        return (a.lastVisitedAt || '').localeCompare(b.lastVisitedAt || '') * dir;
      case 'updatedAt':
        return a.updatedAt.localeCompare(b.updatedAt) * dir;
      case 'dateBookmarked':
      default:
        return a.dateBookmarked.localeCompare(b.dateBookmarked) * dir;
    }
  });

  return list;
}

export function pickRandomUnsolved(problems: Problem[], excludeIds: string[] = []): Problem | null {
  const excluded = new Set(excludeIds);
  const pool = problems.filter((p) => p.status !== 'solved' && p.status !== 'abandoned' && !excluded.has(p.id));
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}
