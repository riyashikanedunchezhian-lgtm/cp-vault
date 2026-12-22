import React, { useState } from 'react';
import type { Collection, Platform, Priority, ProblemStatus } from '@/types';
import { addProblem } from '@/services/problems';
import { parseProblemUrl } from '@/utils/id';
import { Modal } from '@/components/ui/Modal';

interface QuickAddProblemModalProps {
  open: boolean;
  onClose: () => void;
  collections: Collection[];
  onAdded?: (problemId: string) => void;
}

export const QuickAddProblemModal: React.FC<QuickAddProblemModalProps> = ({
  open,
  onClose,
  collections,
  onAdded,
}) => {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<Platform>('leetcode');
  const [difficulty, setDifficulty] = useState('Medium');
  const [rating, setRating] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [status, setStatus] = useState<ProblemStatus>('todo');
  const [priority, setPriority] = useState<Priority>('medium');
  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [addToRevision, setAddToRevision] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleUrlChange = (val: string) => {
    setUrl(val);
    setError('');
    const parsed = parseProblemUrl(val);
    if (parsed) {
      setPlatform(parsed.platform);
      if (!title.trim()) {
        const pretty = parsed.platformProblemId
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        setTitle(pretty);
      }
      if (parsed.platform === 'codeforces') {
        setDifficulty('Unrated');
      }
    }
  };

  const toggleCol = (id: string) => {
    setSelectedCols((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const reset = () => {
    setUrl('');
    setTitle('');
    setPlatform('leetcode');
    setDifficulty('Medium');
    setRating('');
    setTagsInput('');
    setStatus('todo');
    setPriority('medium');
    setSelectedCols([]);
    setAddToRevision(false);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!url.trim() || !title.trim()) {
      setError('Problem URL and title are required.');
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const numRating = rating.trim() ? Number(rating.trim()) : undefined;
      const res = await addProblem({
        platform,
        title: title.trim(),
        url: url.trim(),
        difficulty: platform === 'codeforces' && numRating ? String(numRating) : difficulty,
        rating: Number.isFinite(numRating) ? numRating : undefined,
        tags,
        status,
        priority,
        collectionIds: selectedCols,
        addToRevision,
      });

      if (res.duplicate) {
        setError(`Already in your vault: "${res.problem.title}".`);
        setSubmitting(false);
        return;
      }

      reset();
      onClose();
      onAdded?.(res.problem.id);
    } catch (err) {
      setError(String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Add Problem"
      subtitle="Paste a LeetCode or Codeforces URL to auto-detect platform metadata."
      widthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-vault-textMuted">Problem URL *</label>
          <input
            type="url"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="https://leetcode.com/problems/two-sum/"
            className="vault-input"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-vault-textMuted">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Two Sum"
              className="vault-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-vault-textMuted">Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as Platform)}
              className="vault-input"
            >
              <option value="leetcode">LeetCode</option>
              <option value="codeforces">Codeforces</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-vault-textMuted">Difficulty</label>
            {platform === 'codeforces' ? (
              <input
                type="number"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="1400"
                min={800}
                max={3500}
                step={100}
                className="vault-input"
              />
            ) : (
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="vault-input"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Unrated">Unrated</option>
              </select>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-vault-textMuted">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProblemStatus)}
              className="vault-input"
            >
              <option value="todo">Todo</option>
              <option value="attempted">Attempted</option>
              <option value="solved">Solved</option>
              <option value="revisit">Revisit</option>
              <option value="abandoned">Abandoned</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium text-vault-textMuted">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="vault-input"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-vault-textMuted">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="Arrays, Hashing, Dynamic Programming"
            className="vault-input"
          />
        </div>

        {collections.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-vault-textMuted">Collections</label>
            <div className="flex flex-wrap gap-1.5">
              {collections.map((c) => {
                const active = selectedCols.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCol(c.id)}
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
        )}

        <label className="flex cursor-pointer items-center gap-2 text-xs text-vault-textMuted">
          <input
            type="checkbox"
            checked={addToRevision}
            onChange={(e) => setAddToRevision(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-vault-border bg-vault-bg accent-violet-500"
          />
          Add immediately to Spaced Repetition Revision Queue
        </label>

        <div className="flex items-center justify-end gap-2 border-t border-vault-border pt-3">
          <button type="button" onClick={onClose} className="vault-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="vault-btn-primary">
            {submitting ? 'Saving...' : 'Add Problem'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
