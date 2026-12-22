import React, { useMemo, useState } from 'react';
import { BookOpen, Code2, Search } from 'lucide-react';
import type { Note, Problem, Solution } from '@/types';
import { formatShortDate } from '@/utils/date';
import { PlatformBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface KnowledgeVaultPageProps {
  problems: Problem[];
  notes: Note[];
  solutions: Solution[];
  onOpenProblem: (id: string) => void;
}

export const KnowledgeVaultPage: React.FC<KnowledgeVaultPageProps> = ({
  problems,
  notes,
  solutions,
  onOpenProblem,
}) => {
  const [query, setQuery] = useState('');

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pMap = new Map(problems.map((p) => [p.id, p]));
    const solCounts = new Map<string, number>();
    solutions.forEach((s) => solCounts.set(s.problemId, (solCounts.get(s.problemId) || 0) + 1));

    return notes
      .map((n) => ({ note: n, problem: pMap.get(n.problemId), solutionCount: solCounts.get(n.problemId) || 0 }))
      .filter(({ note, problem, solutionCount }) => {
        if (!problem) return false;
        const hasContent =
          solutionCount > 0 ||
          [
            note.intuition,
            note.bruteForce,
            note.optimized,
            note.algorithm,
            note.observations,
            note.edgeCases,
            note.mistakes,
            note.lessonsLearned,
            note.personalHints,
            note.markdownNotes,
          ].some((v) => v && v.trim().length > 0);
        if (!hasContent) return false;
        if (!q) return true;
        const hay = `${problem.title} ${problem.tags.join(' ')} ${note.intuition} ${note.algorithm} ${note.observations} ${note.lessonsLearned} ${note.markdownNotes}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt));
  }, [problems, notes, solutions, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Knowledge Vault</h1>
          <p className="text-xs text-vault-textMuted">Search all intuitions, approaches, edge cases, and lessons learned.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-vault-textDim" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, tricks, patterns..."
            className="vault-input pl-8 py-1.5 text-xs"
          />
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={query ? 'No matching knowledge entries' : 'Your Knowledge Vault is empty'}
          description="Open any problem and record your intuition, complexity, edge cases, or solution code. Everything autosaves here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {entries.map(({ note, problem, solutionCount }) => (
            <button
              key={note.id}
              type="button"
              onClick={() => onOpenProblem(problem!.id)}
              className="vault-card flex flex-col justify-between p-4 text-left transition-colors hover:border-vault-accent/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlatformBadge platform={problem!.platform} />
                    <span className="truncate text-sm font-semibold text-vault-text">{problem!.title}</span>
                  </div>
                  {solutionCount > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded bg-vault-bg px-1.5 py-0.5 text-[10px] text-cyan-400">
                      <Code2 className="h-3 w-3" /> {solutionCount}
                    </span>
                  )}
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-vault-textMuted">
                  {note.intuition || note.optimized || note.algorithm || note.lessonsLearned || note.markdownNotes || 'Saved solution code available.'}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-vault-borderSubtle pt-2 text-[11px] text-vault-textDim">
                <span className="font-mono">
                  {note.timeComplexity ? `T: ${note.timeComplexity}` : ''}
                  {note.timeComplexity && note.spaceComplexity ? ' · ' : ''}
                  {note.spaceComplexity ? `S: ${note.spaceComplexity}` : ''}
                </span>
                <span>Updated {formatShortDate(note.updatedAt)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
