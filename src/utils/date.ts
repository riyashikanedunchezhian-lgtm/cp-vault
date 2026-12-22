/**
 * Timezone-safe local date utilities.
 * All date keys use YYYY-MM-DD in the user's LOCAL timezone (never UTC slicing bugs).
 */

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0); // noon avoids DST edge shifts
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + Math.round(days));
  return toLocalDateKey(dt);
}

export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const a = parseLocalDateKey(fromKey);
  const b = parseLocalDateKey(toKey);
  const msPerDay = 86_400_000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function isBeforeToday(dateKey: string, todayKey = toLocalDateKey()): boolean {
  return dateKey < todayKey;
}

export function isToday(dateKey: string, todayKey = toLocalDateKey()): boolean {
  return dateKey === todayKey;
}

export function formatShortDate(input?: string): string {
  if (!input) return '—';
  const dt = /^\d{4}-\d{2}-\d{2}$/.test(input) ? parseLocalDateKey(input) : new Date(input);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeDateKey(dateKey: string, todayKey = toLocalDateKey()): string {
  const diff = diffDaysBetweenKeys(todayKey, dateKey);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < -1) return `${Math.abs(diff)}d overdue`;
  return `In ${diff}d`;
}

export function getLastNDaysKeys(n: number, endKey = toLocalDateKey()): string[] {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    keys.push(addDaysToDateKey(endKey, -i));
  }
  return keys;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function formatMinutesHuman(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
