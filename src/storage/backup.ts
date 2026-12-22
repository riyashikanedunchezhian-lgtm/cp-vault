import type { BackupPayload, Problem } from '@/types';
import { db, ensureDefaultSeeds, type CPVaultDatabase } from '@/database/db';
import { DB_SCHEMA_VERSION } from '@/utils/constants';
import { loadSettings, saveSettings } from './settings';

const REQUIRED_ARRAY_KEYS = [
  'problems',
  'collections',
  'tags',
  'notes',
  'solutions',
  'revisions',
  'studyPlans',
  'studyTasks',
  'dailyNotes',
  'focusSessions',
  'contests',
  'contestAttempts',
  'topics',
  'activityEvents',
] as const;

export interface ImportResult {
  success: boolean;
  message: string;
  stats?: {
    problemsAdded: number;
    problemsSkipped: number;
    collectionsAdded: number;
    notesImported: number;
    solutionsImported: number;
  };
  errors?: string[];
}

export async function exportBackupPayload(targetDb: CPVaultDatabase = db): Promise<BackupPayload> {
  const [
    problems,
    collections,
    tags,
    notes,
    solutions,
    revisions,
    studyPlans,
    studyTasks,
    dailyNotes,
    focusSessions,
    contests,
    contestAttempts,
    topics,
    activityEvents,
    settings,
  ] = await Promise.all([
    targetDb.problems.toArray(),
    targetDb.collections.toArray(),
    targetDb.tags.toArray(),
    targetDb.notes.toArray(),
    targetDb.solutions.toArray(),
    targetDb.revisions.toArray(),
    targetDb.studyPlans.toArray(),
    targetDb.studyTasks.toArray(),
    targetDb.dailyNotes.toArray(),
    targetDb.focusSessions.toArray(),
    targetDb.contests.toArray(),
    targetDb.contestAttempts.toArray(),
    targetDb.topics.toArray(),
    targetDb.activityEvents.toArray(),
    loadSettings(),
  ]);

  return {
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'CP Vault',
    encrypted: false,
    data: {
      problems,
      collections,
      tags,
      notes,
      solutions,
      revisions,
      studyPlans,
      studyTasks,
      dailyNotes,
      focusSessions,
      contests,
      contestAttempts,
      topics,
      activityEvents,
      settings,
    },
  };
}

export function validateBackupPayload(input: unknown): { valid: boolean; errors: string[]; payload?: BackupPayload } {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Backup file must be a JSON object.'] };
  }
  const obj = input as Record<string, unknown>;
  if (obj.app !== 'CP Vault') {
    errors.push('Missing or invalid "app" identifier (expected "CP Vault").');
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1) {
    errors.push('Missing or invalid "schemaVersion".');
  }
  if (!obj.data || typeof obj.data !== 'object') {
    errors.push('Missing "data" object.');
    return { valid: false, errors };
  }
  const data = obj.data as Record<string, unknown>;
  for (const key of REQUIRED_ARRAY_KEYS) {
    if (!Array.isArray(data[key])) {
      errors.push(`Field "data.${key}" must be an array.`);
    }
  }
  // Basic shape validation for problems
  if (Array.isArray(data.problems)) {
    for (let i = 0; i < data.problems.length; i++) {
      const p = data.problems[i] as Record<string, unknown> | null;
      if (!p || typeof p.id !== 'string' || typeof p.title !== 'string' || typeof p.url !== 'string') {
        errors.push(`Invalid problem record at index ${i} (requires string id, title, and url).`);
        if (errors.length > 10) break;
      }
    }
  }
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, errors: [], payload: input as BackupPayload };
}

export async function importBackupPayload(
  rawJson: unknown,
  options: { mode?: 'merge' | 'replace' } = {},
  targetDb: CPVaultDatabase = db
): Promise<ImportResult> {
  const mode = options.mode ?? 'merge';
  const validation = validateBackupPayload(rawJson);
  if (!validation.valid || !validation.payload) {
    return {
      success: false,
      message: 'Backup validation failed. No data was modified.',
      errors: validation.errors,
    };
  }

  const { data } = validation.payload;
  let problemsAdded = 0;
  let problemsSkipped = 0;
  let collectionsAdded = 0;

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
      if (mode === 'replace') {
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

      const existingIds = new Set((await targetDb.problems.toArray()).map((p) => p.id));
      const existingUrls = new Set((await targetDb.problems.toArray()).map((p) => p.url));

      for (const p of data.problems) {
        if (mode === 'merge' && (existingIds.has(p.id) || existingUrls.has(p.url))) {
          problemsSkipped++;
        } else {
          await targetDb.problems.put(p);
          existingIds.add(p.id);
          existingUrls.add(p.url);
          problemsAdded++;
        }
      }

      const existingColIds = new Set((await targetDb.collections.toArray()).map((c) => c.id));
      for (const c of data.collections) {
        if (mode === 'replace' || !existingColIds.has(c.id)) {
          await targetDb.collections.put(c);
          collectionsAdded++;
        }
      }

      if (data.tags.length) await targetDb.tags.bulkPut(data.tags);
      if (data.notes.length) await targetDb.notes.bulkPut(data.notes);
      if (data.solutions.length) await targetDb.solutions.bulkPut(data.solutions);
      if (data.revisions.length) await targetDb.revisions.bulkPut(data.revisions);
      if (data.studyPlans.length) await targetDb.studyPlans.bulkPut(data.studyPlans);
      if (data.studyTasks.length) await targetDb.studyTasks.bulkPut(data.studyTasks);
      if (data.dailyNotes.length) await targetDb.dailyNotes.bulkPut(data.dailyNotes);
      if (data.focusSessions.length) await targetDb.focusSessions.bulkPut(data.focusSessions);
      if (data.contests.length) await targetDb.contests.bulkPut(data.contests);
      if (data.contestAttempts.length) await targetDb.contestAttempts.bulkPut(data.contestAttempts);
      if (data.topics.length) await targetDb.topics.bulkPut(data.topics);
      if (data.activityEvents.length) await targetDb.activityEvents.bulkPut(data.activityEvents);
    }
  );

  if (data.settings) {
    await saveSettings(data.settings);
  }
  await ensureDefaultSeeds(targetDb);

  return {
    success: true,
    message: `Imported ${problemsAdded} problems (${problemsSkipped} duplicates skipped).`,
    stats: {
      problemsAdded,
      problemsSkipped,
      collectionsAdded,
      notesImported: data.notes.length,
      solutionsImported: data.solutions.length,
    },
  };
}

export function problemsToCsv(problems: Problem[]): string {
  const headers = [
    'ID',
    'Platform',
    'Platform ID',
    'Title',
    'URL',
    'Difficulty',
    'Rating',
    'Status',
    'Priority',
    'Confidence',
    'Tags',
    'Time Spent (min)',
    'Date Bookmarked',
    'Solved At',
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const rows = problems.map((p) =>
    [
      p.id,
      p.platform,
      p.platformProblemId,
      p.title,
      p.url,
      p.difficulty,
      p.rating ?? '',
      p.status,
      p.priority,
      p.confidence,
      p.tags.join('; '),
      p.timeSpentMinutes,
      p.dateBookmarked,
      p.solvedAt ?? '',
    ]
      .map(esc)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'application/json'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Optional encrypted backup using Web Crypto API (PBKDF2 + AES-GCM).
 */
export async function encryptBackupString(plainJson: string, passphrase: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, enc.encode(plainJson));
  const toB64 = (buf: ArrayBuffer | Uint8Array) =>
    btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));

  return JSON.stringify({
    app: 'CP Vault',
    encrypted: true,
    algorithm: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations: 100_000,
    salt: toB64(salt),
    iv: toB64(iv),
    ciphertext: toB64(cipher),
  });
}

export async function decryptBackupString(envelopeJson: string, passphrase: string): Promise<string> {
  const env = JSON.parse(envelopeJson) as {
    encrypted?: boolean;
    salt: string;
    iv: string;
    ciphertext: string;
    iterations?: number;
  };
  if (!env.encrypted) return envelopeJson;
  const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(env.salt), iterations: env.iterations ?? 100_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) }, aesKey, fromB64(env.ciphertext));
  return new TextDecoder().decode(plain);
}

export async function getStorageEstimate(): Promise<{ usedBytes: number; quotaBytes: number; percentage: number }> {
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      const used = est.usage ?? 0;
      const quota = est.quota ?? 0;
      return {
        usedBytes: used,
        quotaBytes: quota,
        percentage: quota > 0 ? Math.min(100, (used / quota) * 100) : 0,
      };
    } catch {
      // ignore
    }
  }
  return { usedBytes: 0, quotaBytes: 0, percentage: 0 };
}
