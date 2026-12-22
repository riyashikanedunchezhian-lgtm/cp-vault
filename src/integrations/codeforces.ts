export interface CodeforcesContestInfo {
  id: number;
  name: string;
  type: string;
  phase: string;
  durationSeconds: number;
  startTimeSeconds?: number;
  relativeTimeSeconds?: number;
}

/**
 * Fetches upcoming public Codeforces contests from the official public API.
 * Strictly read-only, no authentication, no bypassing rate limits.
 * Returns null if offline or blocked by CORS/network so UI can fall back to manual entry.
 */
export async function fetchUpcomingCodeforcesContests(): Promise<CodeforcesContestInfo[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch('https://codeforces.com/api/contest.list?gym=false', {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as { status: string; result?: CodeforcesContestInfo[] };
    if (json.status !== 'OK' || !Array.isArray(json.result)) return null;
    return json.result
      .filter((c) => c.phase === 'BEFORE')
      .sort((a, b) => (a.startTimeSeconds ?? 0) - (b.startTimeSeconds ?? 0))
      .slice(0, 12);
  } catch {
    return null;
  }
}

export function exportProblemMarkdown(
  problem: {
    title: string;
    platform: string;
    url: string;
    difficulty: string;
    rating?: number;
    tags: string[];
    status: string;
    priority: string;
  },
  note?: {
    intuition?: string;
    bruteForce?: string;
    optimized?: string;
    algorithm?: string;
    dataStructures?: string;
    timeComplexity?: string;
    spaceComplexity?: string;
    observations?: string;
    edgeCases?: string;
    mistakes?: string;
    lessonsLearned?: string;
    personalHints?: string;
    markdownNotes?: string;
  },
  solutions: Array<{ title: string; language: string; code: string; timeComplexity: string; spaceComplexity: string; githubUrl?: string }> = []
): string {
  const lines: string[] = [
    `# ${problem.title}`,
    '',
    `- **Platform:** ${problem.platform}`,
    `- **URL:** ${problem.url}`,
    `- **Difficulty:** ${problem.difficulty}${problem.rating ? ` (${problem.rating})` : ''}`,
    `- **Status:** ${problem.status}`,
    `- **Priority:** ${problem.priority}`,
    `- **Tags:** ${problem.tags.join(', ') || 'None'}`,
    '',
  ];

  if (note) {
    const sections: Array<[string, string | undefined]> = [
      ['Intuition', note.intuition],
      ['Brute-Force Approach', note.bruteForce],
      ['Optimized Approach', note.optimized],
      ['Algorithm & Explanation', note.algorithm],
      ['Data Structures', note.dataStructures],
      ['Important Observations', note.observations],
      ['Edge Cases', note.edgeCases],
      ['Mistakes Made', note.mistakes],
      ['Lessons Learned', note.lessonsLearned],
      ['Personal Hints', note.personalHints],
      ['Additional Notes', note.markdownNotes],
    ];
    if (note.timeComplexity || note.spaceComplexity) {
      lines.push(`## Complexity`, '', `- Time: \`${note.timeComplexity || '—'}\``, `- Space: \`${note.spaceComplexity || '—'}\``, '');
    }
    for (const [heading, content] of sections) {
      if (content && content.trim()) {
        lines.push(`## ${heading}`, '', content.trim(), '');
      }
    }
  }

  if (solutions.length > 0) {
    lines.push('## Solutions', '');
    for (const sol of solutions) {
      lines.push(`### ${sol.title} (${sol.language})`, '');
      if (sol.timeComplexity || sol.spaceComplexity) {
        lines.push(`Time: \`${sol.timeComplexity || '—'}\` | Space: \`${sol.spaceComplexity || '—'}\``);
      }
      if (sol.githubUrl) lines.push(`GitHub: ${sol.githubUrl}`);
      lines.push('', `\`\`\`${sol.language}`, sol.code, '```', '');
    }
  }

  return lines.join('\n');
}
