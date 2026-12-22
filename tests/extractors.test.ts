import { describe, expect, it } from 'vitest';
import { extractLeetCodeMetadata } from '@/content/leetcode/extractor';
import { extractCodeforcesMetadata } from '@/content/codeforces/extractor';
import { generateProblemId, normalizeProblemUrl, parseProblemUrl } from '@/utils/id';

describe('Problem ID & URL Utilities', () => {
  it('generates deterministic lowercase problem IDs', () => {
    expect(generateProblemId('leetcode', 'Two-Sum')).toBe('leetcode:two-sum');
    expect(generateProblemId('codeforces', '1900A')).toBe('codeforces:1900a');
  });

  it('normalizes LeetCode sub-paths and strips query params', () => {
    expect(normalizeProblemUrl('https://leetcode.com/problems/two-sum/description/?envType=daily')).toBe(
      'https://leetcode.com/problems/two-sum'
    );
  });

  it('parses LeetCode and Codeforces URLs accurately', () => {
    expect(parseProblemUrl('https://leetcode.com/problems/lru-cache/')).toEqual({
      platform: 'leetcode',
      platformProblemId: 'lru-cache',
    });
    expect(parseProblemUrl('https://codeforces.com/problemset/problem/1900/B')).toEqual({
      platform: 'codeforces',
      platformProblemId: '1900B',
      contestId: '1900',
    });
    expect(parseProblemUrl('https://codeforces.com/contest/1850/problem/C')).toEqual({
      platform: 'codeforces',
      platformProblemId: '1850C',
      contestId: '1850',
    });
    expect(parseProblemUrl('https://example.com/foo')).toBeNull();
  });
});

describe('Metadata Extraction', () => {
  it('extracts LeetCode title, difficulty, and tags from DOM', () => {
    document.body.innerHTML = `
      <div data-cy="question-title">1. Two Sum</div>
      <div diff="easy">Easy</div>
      <a href="/tag/array/">Array</a>
      <a href="/tag/hash-table/">Hash Table</a>
    `;
    const meta = extractLeetCodeMetadata(document, 'https://leetcode.com/problems/two-sum/description/');
    expect(meta).not.toBeNull();
    expect(meta?.platform).toBe('leetcode');
    expect(meta?.platformProblemId).toBe('two-sum');
    expect(meta?.title).toBe('Two Sum');
    expect(meta?.difficulty).toBe('Easy');
    expect(meta?.tags).toEqual(['Array', 'Hash Table']);
    expect(meta?.url).toBe('https://leetcode.com/problems/two-sum');
  });

  it('extracts Codeforces title, contest name, rating, and tags from DOM', () => {
    document.body.innerHTML = `
      <div class="problem-statement"><div class="header"><div class="title">A. Cover in Water</div></div></div>
      <div id="sidebar"><table class="rtable"><tbody><tr><td><a href="/contest/1900">Codeforces Round 911 (Div. 2)</a></td></tr></tbody></table></div>
      <span class="tag-box">*800</span>
      <span class="tag-box">greedy</span>
      <span class="tag-box">implementation</span>
    `;
    const meta = extractCodeforcesMetadata(document, 'https://codeforces.com/problemset/problem/1900/A');
    expect(meta).not.toBeNull();
    expect(meta?.platform).toBe('codeforces');
    expect(meta?.platformProblemId).toBe('1900A');
    expect(meta?.title).toBe('Cover in Water');
    expect(meta?.rating).toBe(800);
    expect(meta?.difficulty).toBe('800');
    expect(meta?.contestName).toBe('Codeforces Round 911 (Div. 2)');
    expect(meta?.tags).toEqual(['greedy', 'implementation']);
  });
});
