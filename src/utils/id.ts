import type { Platform } from '@/types';

/**
 * Generates a stable, deterministic problem ID from platform and platform-specific slug/code.
 */
export function generateProblemId(platform: Platform, platformProblemId: string): string {
  const normalized = platformProblemId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${platform}:${normalized || 'unknown'}`;
}

/**
 * Normalizes a problem URL by stripping query parameters, hash fragments, and trailing slashes.
 */
export function normalizeProblemUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    parsed.search = '';
    parsed.hash = '';
    let path = parsed.pathname.replace(/\/+$/, '');
    // Canonicalize LeetCode sub-paths like /description, /solutions, /submissions
    if (parsed.hostname.includes('leetcode.com')) {
      const m = path.match(/^(\/problems\/[^/]+)/i);
      if (m) path = m[1];
    }
    return `${parsed.origin}${path}`;
  } catch {
    return rawUrl.trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
  }
}

/**
 * Extracts platform and platformProblemId from a URL if it belongs to LeetCode or Codeforces.
 */
export function parseProblemUrl(rawUrl: string): {
  platform: Platform;
  platformProblemId: string;
  contestId?: string;
} | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (host.includes('leetcode.com')) {
      const match = path.match(/\/problems\/([^/]+)/i);
      if (match) {
        return { platform: 'leetcode', platformProblemId: match[1].toLowerCase() };
      }
    }

    if (host.includes('codeforces.com')) {
      // /problemset/problem/1900/A
      const psMatch = path.match(/\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/i);
      if (psMatch) {
        return {
          platform: 'codeforces',
          platformProblemId: `${psMatch[1]}${psMatch[2].toUpperCase()}`,
          contestId: psMatch[1],
        };
      }
      // /contest/1900/problem/A or /gym/104000/problem/B
      const cMatch = path.match(/\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z0-9]+)/i);
      if (cMatch) {
        return {
          platform: 'codeforces',
          platformProblemId: `${cMatch[1]}${cMatch[2].toUpperCase()}`,
          contestId: cMatch[1],
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Generates a unique random ID for records (notes, collections, tasks, etc.).
 */
export function createUid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
