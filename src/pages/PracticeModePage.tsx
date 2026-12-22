import React, { useMemo, useState } from 'react';
import { Shuffle, Zap } from 'lucide-react';
import type { Platform, Problem, Revision, Topic } from '@/types';
import { computeTopicMastery } from '@/analytics/engine';
import { toLocalDateKey } from '@/utils/date';
import { DifficultyBadge, PlatformBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface PracticeModePageProps {
  problems: Problem[];
  topics: Topic[];
  revisions: Revision[];
  onOpenProblem: (id: string) => void;
}

export const PracticeModePage: React.FC<PracticeModePageProps> = ({
  problems,
  topics,
  revisions,
  onOpenProblem,
}) => {
  const [mode, setMode] = useState<'practice' | 'weak'>('practice');
  const [platform, setPlatform] = useState<Platform | 'all'>('all');
  const [difficulty, setDifficulty] = useState('all');
  const [topic, setTopic] = useState('all');
  const [count, setCount] = useState(5);
  const [generated, setGenerated] = useState<Array<{ problem: Problem; reason: string }>>([]);

  const todayKey = toLocalDateKey();
  const masteryRows = useMemo(
    () => computeTopicMastery(topics, problems, revisions, todayKey),
    [topics, problems, revisions, todayKey]
  );

  const weakTopics = useMemo(
    () => masteryRows.filter((r) => r.total > 0 && r.masteryScore < 65).sort((a, b) => a.masteryScore - b.masteryScore),
    [masteryRows]
  );

  const allTags = useMemo(() => {
    const s = new Set<string>();
    problems.forEach((p) => p.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [problems]);

  const generateSession = () => {
    if (mode === 'practice') {
      const pool = problems.filter((p) => {
        if (platform !== 'all' && p.platform !== platform) return false;
        if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
        if (topic !== 'all' && !p.tags.some((t) => t.toLowerCase() === topic.toLowerCase())) return false;
        if (p.status === 'solved' || p.status === 'abandoned') return false;
        return true;
      });
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
      setGenerated(
        shuffled.map((p) => ({
          problem: p,
          reason: `Matched ${platform === 'all' ? 'any platform' : platform}, ${p.status} status${topic !== 'all' ? `, topic ${topic}` : ''}.`,
        }))
      );
    } else {
      const overdueSet = new Set(
        revisions.filter((r) => r.status === 'scheduled' && r.dueDate <= todayKey).map((r) => r.problemId)
      );
      const weakNames = new Set(weakTopics.map((w) => w.topic.toLowerCase()));
      const scored = problems
        .map((p) => {
          const isOverdue = overdueSet.has(p.id);
          const matchedWeak = p.tags.filter((t) => weakNames.has(t.toLowerCase()));
          const score = (isOverdue ? 100 : 0) + matchedWeak.length * 25 + (p.status === 'revisit' ? 30 : 0) + (p.status !== 'solved' ? 15 : 0);
          const reasons: string[] = [];
          if (isOverdue) reasons.push('Overdue for spaced repetition');
          if (matchedWeak.length > 0) reasons.push(`Weak topic: ${matchedWeak.join(', ')}`);
          if (p.status === 'revisit') reasons.push('Marked for revisit');
          if (reasons.length === 0) reasons.push('Saved unsolved problem');
          return { problem: p, score, reason: reasons.join(' · ') };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, count);
      setGenerated(scored.map(({ problem, reason }) => ({ problem, reason })));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-vault-text">Practice & Weak Topic Mode</h1>
        <p className="text-xs text-vault-textMuted">
          Targeted sessions generated exclusively from your stored problems, mastery scores, and overdue revisions.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('practice')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${mode === 'practice' ? 'border-vault-accent bg-vault-accentSoft text-vault-text' : 'border-vault-border bg-vault-card text-vault-textMuted'}`}
        >
          Custom Practice Set
        </button>
        <button
          type="button"
          onClick={() => setMode('weak')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${mode === 'weak' ? 'border-vault-accent bg-vault-accentSoft text-vault-text' : 'border-vault-border bg-vault-card text-vault-textMuted'}`}
        >
          Weak Topic Focus ({weakTopics.length})
        </button>
      </div>

      <div className="vault-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          {mode === 'practice' && (
            <>
              <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform | 'all')} className="vault-input text-xs">
                <option value="all">Any Platform</option>
                <option value="leetcode">LeetCode</option>
                <option value="codeforces">Codeforces</option>
              </select>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="vault-input text-xs">
                <option value="all">Any Difficulty</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className="vault-input text-xs">
                <option value="all">Any Topic</option>
                {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </>
          )}
          <div className="flex items-center gap-2">
            <input type="number" min={1} max={20} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} className="vault-input w-20 text-xs" />
            <button type="button" onClick={generateSession} className="vault-btn-primary flex-1 text-xs">
              <Shuffle className="h-3.5 w-3.5" /> Generate
            </button>
          </div>
        </div>
      </div>

      {generated.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="Ready when you are"
          description="Choose Practice Mode or Weak Topic Mode above, then click Generate to assemble a transparent set with reasons for each pick."
        />
      ) : (
        <div className="space-y-2.5">
          {generated.map(({ problem, reason }) => (
            <button
              key={problem.id}
              type="button"
              onClick={() => onOpenProblem(problem.id)}
              className="vault-card flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:border-vault-accent/50"
            >
              <div>
                <div className="flex items-center gap-2">
                  <PlatformBadge platform={problem.platform} />
                  <span className="text-sm font-semibold text-vault-text">{problem.title}</span>
                  <DifficultyBadge difficulty={problem.difficulty} rating={problem.rating} />
                </div>
                <p className="mt-1 text-xs text-vault-textDim">Why selected: {reason}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
