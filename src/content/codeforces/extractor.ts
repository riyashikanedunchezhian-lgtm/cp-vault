import type { ExtractedProblemMetadata } from '@/types';
import { normalizeProblemUrl, parseProblemUrl } from '@/utils/id';

/**
 * Pure, DOM-testable metadata extractor for Codeforces problem pages.
 * Supports /problemset/problem/{contest}/{idx}, /contest/{id}/problem/{idx}, and /gym/{id}/problem/{idx}.
 */
export function extractCodeforcesMetadata(doc: Document, rawUrl: string): ExtractedProblemMetadata | null {
  const parsed = parseProblemUrl(rawUrl);
  if (!parsed || parsed.platform !== 'codeforces') return null;

  const url = normalizeProblemUrl(rawUrl);

  // Title extraction
  let title = '';
  const headerTitle = doc.querySelector('.problem-statement .header .title');
  if (headerTitle?.textContent?.trim()) {
    title = headerTitle.textContent.trim().replace(/^[A-Z0-9]+\.\s*/, '').trim();
  }
  if (!title && doc.title) {
    title = doc.title
      .replace(/^Problem\s*-\s*[A-Z0-9]+\s*-\s*/i, '')
      .replace(/\s*-\s*Codeforces.*$/i, '')
      .trim();
  }
  if (!title) {
    title = parsed.platformProblemId;
  }

  // Contest name extraction
  let contestName: string | undefined;
  const contestLink = doc.querySelector('#sidebar .rtable a[href*="/contest/"], #sidebar .rtable a[href*="/gym/"]');
  if (contestLink?.textContent?.trim()) {
    contestName = contestLink.textContent.trim();
  }

  // Tags & numeric rating extraction (e.g., *1400)
  const tags = new Set<string>();
  let rating: number | undefined;
  const tagBoxes = doc.querySelectorAll('.tag-box');
  for (const el of Array.from(tagBoxes)) {
    const raw = (el.textContent || '').trim();
    if (!raw) continue;
    const ratingMatch = raw.match(/^\*(\d{3,4})$/);
    if (ratingMatch) {
      rating = Number(ratingMatch[1]);
    } else {
      tags.add(raw);
    }
  }

  let difficulty = 'Unrated';
  if (typeof rating === 'number') {
    difficulty = String(rating);
  }

  return {
    platform: 'codeforces',
    platformProblemId: parsed.platformProblemId,
    title,
    url,
    difficulty,
    rating,
    tags: Array.from(tags),
    contestName,
    contestId: parsed.contestId,
  };
}
