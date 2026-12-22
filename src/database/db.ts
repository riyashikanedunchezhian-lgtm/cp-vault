import Dexie, { type Table } from 'dexie';
import type {
  ActivityEvent,
  Collection,
  Contest,
  ContestAttempt,
  DailyNote,
  FocusSession,
  Note,
  Problem,
  Revision,
  Solution,
  StudyPlan,
  StudyTask,
  Tag,
  Topic,
} from '@/types';
import { BUILTIN_TOPICS, DEFAULT_COLLECTIONS } from '@/utils/constants';
import { createUid } from '@/utils/id';

export class CPVaultDatabase extends Dexie {
  problems!: Table<Problem, string>;
  collections!: Table<Collection, string>;
  tags!: Table<Tag, string>;
  notes!: Table<Note, string>;
  solutions!: Table<Solution, string>;
  revisions!: Table<Revision, string>;
  studyPlans!: Table<StudyPlan, string>;
  studyTasks!: Table<StudyTask, string>;
  dailyNotes!: Table<DailyNote, string>;
  focusSessions!: Table<FocusSession, string>;
  contests!: Table<Contest, string>;
  contestAttempts!: Table<ContestAttempt, string>;
  topics!: Table<Topic, string>;
  activityEvents!: Table<ActivityEvent, string>;

  constructor(name = 'CPVaultDB') {
    super(name);
    this.version(1).stores({
      problems: 'id, platform, platformProblemId, status, priority, difficulty, dateBookmarked, lastVisitedAt, solvedAt, *tags, *collectionIds',
      collections: 'id, name, parentId, isDefault',
      tags: 'id, name',
      notes: 'id, problemId, updatedAt',
      solutions: 'id, problemId, language, updatedAt',
      revisions: 'id, problemId, dueDate, status',
      studyPlans: 'id, isActive, startDate',
      studyTasks: 'id, planId, scheduledDate, problemId, completed',
      dailyNotes: 'date',
      focusSessions: 'id, problemId, topic, dateKey, startedAt',
      contests: 'id, platform, type, startTime',
      contestAttempts: 'id, completed, startedAt',
      topics: 'id, name, category, isCustom',
      activityEvents: 'id, type, problemId, topic, dateKey, timestamp',
    });
  }
}

export const db = new CPVaultDatabase();

let seedPromise: Promise<void> | null = null;

/**
 * Ensures default collections and standard algorithmic topics exist without duplicating records.
 * Never seeds fake problems or fake analytics.
 */
export async function ensureDefaultSeeds(targetDb: CPVaultDatabase = db): Promise<void> {
  if (targetDb === db && seedPromise) return seedPromise;

  const run = async () => {
    const now = new Date().toISOString();
    const existingCollections = await targetDb.collections.count();
    if (existingCollections === 0) {
      await targetDb.collections.bulkAdd(
        DEFAULT_COLLECTIONS.map((col) => ({
          id: createUid('col'),
          name: col.name,
          description: col.description,
          color: col.color,
          parentId: null,
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        }))
      );
    }

    const existingTopics = await targetDb.topics.count();
    if (existingTopics === 0) {
      await targetDb.topics.bulkAdd(
        BUILTIN_TOPICS.map((t) => ({
          id: `topic:${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          name: t.name,
          category: t.category,
          isCustom: false,
          manualMasteryOverride: null,
          updatedAt: now,
        }))
      );
    }
  };

  if (targetDb === db) {
    seedPromise = run();
    return seedPromise;
  }
  return run();
}

export async function runIntegrityCheck(targetDb: CPVaultDatabase = db): Promise<{
  ok: boolean;
  issues: string[];
  counts: Record<string, number>;
}> {
  const issues: string[] = [];
  const problems = await targetDb.problems.toArray();
  const problemIds = new Set(problems.map((p) => p.id));
  const collections = await targetDb.collections.toArray();
  const colIds = new Set(collections.map((c) => c.id));
  const notes = await targetDb.notes.toArray();
  const solutions = await targetDb.solutions.toArray();
  const revisions = await targetDb.revisions.toArray();

  // Check duplicate URLs
  const seenUrls = new Set<string>();
  for (const p of problems) {
    if (seenUrls.has(p.url)) {
      issues.push(`Duplicate URL detected: ${p.url}`);
    }
    seenUrls.add(p.url);
    for (const cid of p.collectionIds) {
      if (!colIds.has(cid)) {
        issues.push(`Problem "${p.title}" references missing collection ID ${cid}`);
      }
    }
  }

  for (const n of notes) {
    if (!problemIds.has(n.problemId)) {
      issues.push(`Orphan note referencing missing problem ${n.problemId}`);
    }
  }
  for (const s of solutions) {
    if (!problemIds.has(s.problemId)) {
      issues.push(`Orphan solution referencing missing problem ${s.problemId}`);
    }
  }
  for (const r of revisions) {
    if (!problemIds.has(r.problemId)) {
      issues.push(`Orphan revision referencing missing problem ${r.problemId}`);
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    counts: {
      problems: problems.length,
      collections: collections.length,
      notes: notes.length,
      solutions: solutions.length,
      revisions: revisions.length,
      focusSessions: await targetDb.focusSessions.count(),
      studyTasks: await targetDb.studyTasks.count(),
      contests: await targetDb.contests.count(),
      topics: await targetDb.topics.count(),
      activityEvents: await targetDb.activityEvents.count(),
    },
  };
}

export async function clearAllDatabaseData(targetDb: CPVaultDatabase = db): Promise<void> {
  await targetDb.transaction(
    'rw',
    [
      targetDb.problems,
      targetDb.collections,
      targetDb.tags,
      targetDb.notes,
      targetDb.solutions,
      targetDb.revisions,
      targetDb.studyPlans,
      targetDb.studyTasks,
      targetDb.dailyNotes,
      targetDb.focusSessions,
      targetDb.contests,
      targetDb.contestAttempts,
      targetDb.topics,
      targetDb.activityEvents,
    ],
    async () => {
      await Promise.all([
        targetDb.problems.clear(),
        targetDb.collections.clear(),
        targetDb.tags.clear(),
        targetDb.notes.clear(),
        targetDb.solutions.clear(),
        targetDb.revisions.clear(),
        targetDb.studyPlans.clear(),
        targetDb.studyTasks.clear(),
        targetDb.dailyNotes.clear(),
        targetDb.focusSessions.clear(),
        targetDb.contests.clear(),
        targetDb.contestAttempts.clear(),
        targetDb.topics.clear(),
        targetDb.activityEvents.clear(),
      ]);
    }
  );
  seedPromise = null;
  await ensureDefaultSeeds(targetDb);
}
