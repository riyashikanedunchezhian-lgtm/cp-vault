import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  CodeLanguage,
  Collection,
  Note,
  Priority,
  Problem,
  ProblemStatus,
  Revision,
  Solution,
} from '@/types';
import { db } from '@/database/db';
import {
  addSolution,
  deleteProblem,
  getOrCreateNote,
  saveNote,
  updateProblem,
} from '@/services/problems';
import { createInitialRevision } from '@/revision/engine';
import { exportProblemMarkdown } from '@/integrations/codeforces';
import { downloadTextFile } from '@/storage/backup';
import { highlightCode } from '@/utils/highlight';
import { DifficultyBadge, PlatformBadge } from '@/components/ui/Badges';

interface ProblemDetailPageProps {
  problem: Problem;
  allProblems: Problem[];
  collections: Collection[];
  solutions: Solution[];
  revision?: Revision;
  onBack: () => void;
  onOpenProblem: (id: string) => void;
}

const NOTE_SECTIONS: Array<{ key: keyof Note; label: string; placeholder: string; rows?: number }> = [
  { key: 'intuition', label: 'Problem Intuition', placeholder: 'What was your first insight or mental model?', rows: 3 },
  { key: 'bruteForce', label: 'Brute-Force Approach', placeholder: 'Baseline approach and why it is too slow...', rows: 2 },
  { key: 'optimized', label: 'Optimized Approach', placeholder: 'How did you optimize it?', rows: 3 },
  { key: 'algorithm', label: 'Algorithm Explanation', placeholder: 'Step-by-step walkthrough of the algorithm...', rows: 4 },
  { key: 'observations', label: 'Important Observations', placeholder: 'Key invariants, monotonicity, greedy proofs...', rows: 2 },
  { key: 'edgeCases', label: 'Edge Cases', placeholder: 'Empty input, duplicates, overflow, n=1...', rows: 2 },
  { key: 'mistakes', label: 'Mistakes Made', placeholder: 'Bugs, WA/TLE causes, missed constraints...', rows: 2 },
  { key: 'lessonsLearned', label: 'Lessons Learned', placeholder: 'What pattern should you remember next time?', rows: 2 },
  { key: 'personalHints', label: 'Personal Hints', placeholder: 'Subtle clues for future revision sessions...', rows: 2 },
  { key: 'markdownNotes', label: 'Additional Markdown Notes', placeholder: 'Free-form notes, derivations, or links...', rows: 4 },
];

export const ProblemDetailPage: React.FC<ProblemDetailPageProps> = ({
  problem,
  allProblems,
  collections,
  solutions,
  revision,
  onBack,
  onOpenProblem,
}) => {
  const [tab, setTab] = useState<'knowledge' | 'solutions' | 'links'>('knowledge');
  const [note, setNote] = useState<Note | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [copiedMsg, setCopiedMsg] = useState('');
  const [tagInput, setTagInput] = useState('');

  // New solution form
  const [showSolForm, setShowSolForm] = useState(false);
  const [solTitle, setSolTitle] = useState('Optimal Solution');
  const [solLang, setSolLang] = useState<CodeLanguage>('cpp');
  const [solCode, setSolCode] = useState('');
  const [solTime, setSolTime] = useState('O(n)');
  const [solSpace, setSolSpace] = useState('O(1)');
  const [solGithub, setSolGithub] = useState('');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    getOrCreateNote(problem.id).then((n) => {
      if (active) setNote(n);
    });
    return () => {
      active = false;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [problem.id]);

  const handleNoteChange = (key: keyof Note, val: string) => {
    if (!note) return;
    const next: Note = { ...note, [key]: val };
    setNote(next);
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      await saveNote(next);
      setSaveState('saved');
    }, 350);
  };

  const handleCopy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedMsg(label);
    setTimeout(() => setCopiedMsg(''), 1800);
  };

  const handleExportMd = () => {
    const md = exportProblemMarkdown(problem, note || undefined, solutions);
    downloadTextFile(`${problem.platformProblemId}.md`, md, 'text/markdown');
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = tagInput.trim();
    if (!t || problem.tags.includes(t)) return;
    await updateProblem(problem.id, { tags: [...problem.tags, t] });
    setTagInput('');
  };

  const handleAddToRevision = async () => {
    if (revision) return;
    await db.revisions.add(createInitialRevision(problem.id));
  };

  const handleSaveSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solCode.trim()) return;
    await addSolution({
      problemId: problem.id,
      title: solTitle.trim() || 'Solution',
      language: solLang,
      code: solCode,
      timeComplexity: solTime.trim(),
      spaceComplexity: solSpace.trim(),
      githubUrl: solGithub.trim() || undefined,
    });
    setSolCode('');
    setSolGithub('');
    setShowSolForm(false);
  };

  const handleToggleCollection = async (colId: string) => {
    const next = problem.collectionIds.includes(colId)
      ? problem.collectionIds.filter((id) => id !== colId)
      : [...problem.collectionIds, colId];
    await updateProblem(problem.id, { collectionIds: next });
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${problem.title}" and all its notes & solutions?`)) return;
    await deleteProblem(problem.id);
    onBack();
  };

  const otherProblems = allProblems.filter((p) => p.id !== problem.id);

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <button type="button" onClick={onBack} className="vault-btn-ghost -ml-2 py-1 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Problems
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <PlatformBadge platform={problem.platform} />
            <h1 className="text-xl font-bold tracking-tight text-vault-text">{problem.title}</h1>
            <DifficultyBadge difficulty={problem.difficulty} rating={problem.rating} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-vault-textDim">
            <span className="font-mono">{problem.platformProblemId}</span>
            {problem.contestName && <span>· {problem.contestName}</span>}
            <span>·</span>
            <span className="text-emerald-400">
              {saveState === 'saving' ? 'Autosaving...' : 'All changes saved locally'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {copiedMsg && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-xs text-emerald-400">
              <Check className="h-3 w-3" /> {copiedMsg}
            </span>
          )}
          <button
            type="button"
            onClick={() => handleCopy(problem.url, 'URL copied')}
            className="vault-btn-secondary py-1.5 text-xs"
          >
            <Copy className="h-3.5 w-3.5" /> Copy URL
          </button>
          <button
            type="button"
            onClick={handleExportMd}
            className="vault-btn-secondary py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export .md
          </button>
          <a href={problem.url} target="_blank" rel="noreferrer" className="vault-btn-primary py-1.5 text-xs">
            Open Problem <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={handleDelete}
            className="vault-btn-ghost p-2 text-rose-400 hover:bg-rose-500/10"
            title="Delete problem"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Metadata Controls */}
      <div className="vault-card grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
        <div>
          <label className="mb-1 block text-[11px] text-vault-textDim">Status</label>
          <select
            value={problem.status}
            onChange={(e) => updateProblem(problem.id, { status: e.target.value as ProblemStatus })}
            className="vault-input py-1.5 text-xs"
          >
            <option value="todo">Todo</option>
            <option value="attempted">Attempted</option>
            <option value="solved">Solved</option>
            <option value="revisit">Revisit</option>
            <option value="abandoned">Abandoned</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-vault-textDim">Priority</label>
          <select
            value={problem.priority}
            onChange={(e) => updateProblem(problem.id, { priority: e.target.value as Priority })}
            className="vault-input py-1.5 text-xs"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-vault-textDim">Confidence ({problem.confidence}/5)</label>
          <div className="flex items-center gap-1 pt-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateProblem(problem.id, { confidence: n })}
                className={`h-6 w-6 rounded text-xs font-medium transition-colors ${
                  n <= problem.confidence
                    ? 'bg-vault-accent text-white'
                    : 'bg-vault-bg text-vault-textDim hover:text-vault-text'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="col-span-2 flex items-end justify-between gap-2">
          <button
            type="button"
            onClick={handleAddToRevision}
            disabled={Boolean(revision)}
            className="vault-btn-secondary w-full py-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
            {revision ? `In Revision Queue (due ${revision.dueDate})` : 'Add to Revision Queue'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-vault-border">
        {[
          { id: 'knowledge' as const, label: 'Knowledge Notes' },
          { id: 'solutions' as const, label: `Solutions (${solutions.length})` },
          { id: 'links' as const, label: 'Tags, Collections & Links' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'border-vault-accent text-vault-text'
                : 'border-transparent text-vault-textMuted hover:text-vault-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'knowledge' && note && (
        <div className="space-y-4">
          <div className="vault-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-vault-textMuted">Data Structures Used</label>
              <input
                type="text"
                value={note.dataStructures}
                onChange={(e) => handleNoteChange('dataStructures', e.target.value)}
                placeholder="HashMap, Monotonic Stack..."
                className="vault-input py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-vault-textMuted">Time Complexity</label>
              <input
                type="text"
                value={note.timeComplexity}
                onChange={(e) => handleNoteChange('timeComplexity', e.target.value)}
                placeholder="O(n log n)"
                className="vault-input py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-vault-textMuted">Space Complexity</label>
              <input
                type="text"
                value={note.spaceComplexity}
                onChange={(e) => handleNoteChange('spaceComplexity', e.target.value)}
                placeholder="O(n)"
                className="vault-input py-1.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {NOTE_SECTIONS.map((sec) => (
              <div key={sec.key} className="vault-card p-4">
                <label className="mb-1.5 block text-xs font-semibold text-vault-text">{sec.label}</label>
                <textarea
                  rows={sec.rows || 3}
                  value={String(note[sec.key] ?? '')}
                  onChange={(e) => handleNoteChange(sec.key, e.target.value)}
                  placeholder={sec.placeholder}
                  className="vault-input resize-y font-sans text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'solutions' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setShowSolForm((v) => !v)} className="vault-btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Solution Record
            </button>
          </div>

          {showSolForm && (
            <form onSubmit={handleSaveSolution} className="vault-card space-y-3 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={solTitle}
                  onChange={(e) => setSolTitle(e.target.value)}
                  placeholder="Title"
                  className="vault-input sm:col-span-2 text-xs"
                />
                <select
                  value={solLang}
                  onChange={(e) => setSolLang(e.target.value as CodeLanguage)}
                  className="vault-input text-xs"
                >
                  <option value="cpp">C++</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                  <option value="javascript">JavaScript</option>
                </select>
                <input
                  type="text"
                  value={solTime}
                  onChange={(e) => setSolTime(e.target.value)}
                  placeholder="Time O(n)"
                  className="vault-input font-mono text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={solSpace}
                  onChange={(e) => setSolSpace(e.target.value)}
                  placeholder="Space O(1)"
                  className="vault-input font-mono text-xs"
                />
                <input
                  type="url"
                  value={solGithub}
                  onChange={(e) => setSolGithub(e.target.value)}
                  placeholder="Optional GitHub solution URL"
                  className="vault-input sm:col-span-2 text-xs"
                />
              </div>
              <textarea
                rows={10}
                value={solCode}
                onChange={(e) => setSolCode(e.target.value)}
                placeholder="Paste your solution code here..."
                className="vault-input font-mono text-xs leading-relaxed"
                required
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowSolForm(false)} className="vault-btn-secondary text-xs">
                  Cancel
                </button>
                <button type="submit" className="vault-btn-primary text-xs">
                  Save Solution
                </button>
              </div>
            </form>
          )}

          {solutions.length === 0 && !showSolForm ? (
            <div className="vault-card p-10 text-center">
              <Code2 className="mx-auto h-6 w-6 text-vault-accent" />
              <p className="mt-2 text-sm font-medium text-vault-text">No solutions saved yet</p>
              <p className="mt-1 text-xs text-vault-textDim">
                Store multiple approaches in C++, Python, Java, or JavaScript with complexity notes and GitHub links.
              </p>
            </div>
          ) : (
            solutions.map((sol) => (
              <div key={sol.id} className="vault-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vault-border bg-vault-bg/60 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-vault-text">{sol.title}</span>
                    <span className="rounded bg-vault-accentSoft px-1.5 py-0.5 font-mono text-[10px] uppercase text-vault-accent">
                      {sol.language}
                    </span>
                    <span className="font-mono text-[11px] text-vault-textDim">
                      T: {sol.timeComplexity || '—'} · S: {sol.spaceComplexity || '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {sol.githubUrl && (
                      <a href={sol.githubUrl} target="_blank" rel="noreferrer" className="text-xs text-cyan-400 hover:underline">
                        GitHub ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(sol.code, 'Code copied')}
                      className="vault-btn-ghost py-1 text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => db.solutions.delete(sol.id)}
                      className="vault-btn-ghost py-1 text-xs text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="overflow-x-auto bg-vault-bg p-4 font-mono text-xs leading-relaxed text-slate-200">
                  <code dangerouslySetInnerHTML={{ __html: highlightCode(sol.code, sol.language) }} />
                </pre>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'links' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Tags */}
          <div className="vault-card p-4">
            <h3 className="text-xs font-semibold text-vault-text">Tags</h3>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {problem.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-md border border-vault-border bg-vault-bg px-2 py-0.5 text-xs text-vault-textMuted">
                  {t}
                  <button
                    type="button"
                    onClick={() => updateProblem(problem.id, { tags: problem.tags.filter((x) => x !== t) })}
                    className="text-vault-textDim hover:text-rose-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form onSubmit={handleAddTag} className="mt-3 flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add topic tag..."
                className="vault-input py-1.5 text-xs"
              />
              <button type="submit" className="vault-btn-secondary py-1.5 text-xs">Add</button>
            </form>
          </div>

          {/* Collections */}
          <div className="vault-card p-4">
            <h3 className="text-xs font-semibold text-vault-text">Collections</h3>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {collections.map((c) => {
                const active = problem.collectionIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleToggleCollection(c.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                      active
                        ? 'border-vault-accent bg-vault-accentSoft text-vault-text'
                        : 'border-vault-border bg-vault-bg text-vault-textMuted hover:text-vault-text'
                    }`}
                  >
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Related & Prerequisites */}
          <div className="vault-card p-4 lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-vault-text">Prerequisites</h3>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id && !problem.prerequisiteIds.includes(id)) {
                      updateProblem(problem.id, { prerequisiteIds: [...problem.prerequisiteIds, id] });
                    }
                    e.target.value = '';
                  }}
                  className="vault-input mt-2 py-1.5 text-xs"
                >
                  <option value="">Link a prerequisite problem...</option>
                  {otherProblems.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
                <div className="mt-2 space-y-1">
                  {problem.prerequisiteIds.map((pid) => {
                    const p = allProblems.find((x) => x.id === pid);
                    if (!p) return null;
                    return (
                      <div key={pid} className="flex items-center justify-between rounded bg-vault-bg px-2.5 py-1.5 text-xs">
                        <button type="button" onClick={() => onOpenProblem(pid)} className="text-vault-accent hover:underline">
                          {p.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateProblem(problem.id, { prerequisiteIds: problem.prerequisiteIds.filter((x) => x !== pid) })}
                          className="text-vault-textDim hover:text-rose-400"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-vault-text">Related Problems</h3>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id && !problem.relatedIds.includes(id)) {
                      updateProblem(problem.id, { relatedIds: [...problem.relatedIds, id] });
                    }
                    e.target.value = '';
                  }}
                  className="vault-input mt-2 py-1.5 text-xs"
                >
                  <option value="">Link a related problem...</option>
                  {otherProblems.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
                <div className="mt-2 space-y-1">
                  {problem.relatedIds.map((pid) => {
                    const p = allProblems.find((x) => x.id === pid);
                    if (!p) return null;
                    return (
                      <div key={pid} className="flex items-center justify-between rounded bg-vault-bg px-2.5 py-1.5 text-xs">
                        <button type="button" onClick={() => onOpenProblem(pid)} className="text-vault-accent hover:underline">
                          {p.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateProblem(problem.id, { relatedIds: problem.relatedIds.filter((x) => x !== pid) })}
                          className="text-vault-textDim hover:text-rose-400"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
