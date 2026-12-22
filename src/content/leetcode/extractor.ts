import type { ExtractedProblemMetadata } from '@/types';
import { normalizeProblemUrl, parseProblemUrl } from '@/utils/id';

/**
 * Pure, DOM-testable metadata extractor for LeetCode problem pages.
 * Uses resilient selectors and safe fallbacks if LeetCode redesigns its DOM.
 */
export function extractLeetCodeMetadata(doc: Document, rawUrl: string): ExtractedProblemMetadata | null {
  const parsed = parseProblemUrl(rawUrl);
  if (!parsed || parsed.platform !== 'leetcode') return null;

  const url = normalizeProblemUrl(rawUrl);

  // Title extraction with multiple fallbacks
  let title = '';
  const titleSelectors = [
    '[data-cy="question-title"]',
    'div.text-title-large a',
    'div.text-title-large',
    'a[href^="/problems/"]',
    'h1',
  ];
  for (const sel of titleSelectors) {
    const el = doc.querySelector(sel);
    const text = el?.textContent?.trim();
    if (text && text.length > 1 && text.length < 160 && !/^problems$/i.test(text)) {
      title = text.replace(/^\d+\.\s*/, '').trim();
      break;
    }
  }

  if (!title && doc.title) {
    const cleaned = doc.title.replace(/\s*-\s*LeetCode.*$/i, '').replace(/^\d+\.\s*/, '').trim();
    if (cleaned) title = cleaned;
  }
  if (!title) {
    title = parsed.platformProblemId
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  // Difficulty extraction
  let difficulty = 'Unrated';
  const diffCandidates = doc.querySelectorAll('[diff], div[class*="difficulty"], span[class*="text-difficulty"], div[class*="text-olive"], div[class*="text-yellow"], div[class*="text-pink"]');
  for (const el of Array.from(diffCandidates)) {
    const txt = (el.textContent || '').trim();
    if (/^(Easy|Medium|Hard)$/i.test(txt)) {
      difficulty = txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase();
      break;
    }
  }

  // Fallback check for Tailwind text color classes used by LeetCode
  if (difficulty === 'Unrated') {
    const allSpans = doc.querySelectorAll('div, span');
    for (const el of Array.from(allSpans).slice(0, 300)) {
      if (el.children.length > 0) continue;
      const txt = (el.textContent || '').trim();
      if (/^(Easy|Medium|Hard)$/.test(txt)) {
        difficulty = txt;
        break;
      }
    }
  }

  // Tags extraction
  const tags = new Set<string>();
  const tagLinks = doc.querySelectorAll('a[href^="/tag/"]');
  for (const a of Array.from(tagLinks)) {
    const t = a.textContent?.trim();
    if (t && t.length <= 40) tags.add(t);
  }

  return {
    platform: 'leetcode',
    platformProblemId: parsed.platformProblemId,
    title,
    url,
    difficulty,
    tags: Array.from(tags),
  };
}
