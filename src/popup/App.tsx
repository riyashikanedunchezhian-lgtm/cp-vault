import React, { useEffect, useState } from 'react';
import { Bookmark, Check, ExternalLink, LayoutDashboard, Plus, RotateCcw, Shuffle } from 'lucide-react';
import type { ExtractedProblemMetadata, Problem } from '@/types';
import { db, ensureDefaultSeeds } from '@/database/db';
import { addProblem, deleteProblem, findDuplicateProblem, getOrCreateNote, pickRandomUnsolved, saveNote } from '@/services/problems';
import { applyThemeAndDensity, loadSettings } from '@/storage/settings';
import { bucketRevisions } from '@/revision/engine';
import { parseProblemUrl } from '@/utils/id';
import { DifficultyBadge, PlatformBadge, VaultLogo } from '@/components/ui/Badges';

export const PopupApp: React.FC = () => {
  const [detected, setDetected] = useState<ExtractedProblemMetadata | null>(null);
  const [existing, setExisting] = useState<Problem | null>(null);
  const [totalProblems, setTotalProblems] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [dueCount, setDueCount] = useState(0);
  const [quickNote, setQuickNote] = useState('');
  const [feedback, setFeedback] = useState('');

  const refreshStats = async () => {
    const all = await db.problems.toArray();
    const revs = await db.revisions.toArray();
    setTotalProblems(all.length);
    setSolvedCount(all.filter((p) => p.status === 'solved').length);
    setDueCount(bucketRevisions(revs).totalDue);
  };

  useEffect(() => {
    (async () => {
      await ensureDefaultSeeds();
      const s = await loadSettings();
      applyThemeAndDensity(s);
      await refreshStats();

      if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.url) return;
        const parsed = parseProblemUrl(tab.url);
        if (!parsed) return;

        // Ask content script for full DOM metadata
        let meta: ExtractedProblemMetadata | null = null;
        if (tab.id !== undefined) {
          try {
            const resp = (await chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_METADATA' })) as
              | { metadata?: ExtractedProblemMetadata }
              | undefined;
            if (resp?.metadata) meta = resp.metadata;
          } catch {
            // Fallback to URL-derived metadata
          }
        }

        if (!meta) {
          meta = {
            platform: parsed.platform,
            platformProblemId: parsed.platformProblemId,
            title: (tab.title || parsed.platformProblemId).replace(/\s*-\s*(LeetCode|Codeforces).*$/i, '').trim(),
            url: tab.url,
            difficulty: 'Unrated',
            tags: [],
            contestId: parsed.contestId,
          };
        }

        setDetected(meta);
        const dup = await findDuplicateProblem(meta.url, meta.platform, meta.platformProblemId);
        setExisting(dup || null);
      }
    })();
  }, []);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 1800);
  };

  const handleToggleBookmark = async () => {
    if (!detected) return;
    if (existing) {
      await deleteProblem(existing.id);
      setExisting(null);
      flash('Removed from vault');
    } else {
      const { problem } = await addProblem(detected);
      setExisting(problem);
      flash('Saved to vault ✓');
    }
    await refreshStats();
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detected || !quickNote.trim()) return;
    const { problem } = await addProblem(detected);
    setExisting(problem);
    const note = await getOrCreateNote(problem.id);
    await saveNote({
      ...note,
      intuition: note.intuition ? `${note.intuition}\n\n${quickNote.trim()}` : quickNote.trim(),
    });
    setQuickNote('');
    flash('Quick note saved ✓');
    await refreshStats();
  };

  const openDashboard = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
    } else {
      window.open('./dashboard.html', '_blank');
    }
  };

  const openRandom = async () => {
    const all = await db.problems.toArray();
    const pick = pickRandomUnsolved(all);
    if (!pick) {
      flash('No unsolved problems');
      return;
    }
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: pick.url });
    } else {
      window.open(pick.url, '_blank');
    }
  };

  return (
    <div className="w-[340px] bg-vault-bg p-4 text-vault-text">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-vault-border pb-3">
        <div className="flex items-center gap-2.5">
          <VaultLogo size={28} />
          <div>
            <div className="text-sm font-semibold leading-tight">CP Vault</div>
            <div className="text-[10px] text-vault-textDim">Quick Action Panel</div>
          </div>
        </div>
        <button type="button" onClick={openDashboard} className="vault-btn-primary h-7 px-2.5 text-[11px]">
          <LayoutDashboard className="h-3 w-3" /> Dashboard
        </button>
      </div>

      {/* Mini Stats */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-vault-border bg-vault-card py-2">
          <div className="font-mono text-sm font-bold">{totalProblems}</div>
          <div className="text-[10px] text-vault-textDim">Saved</div>
        </div>
        <div className="rounded-lg border border-vault-border bg-vault-card py-2">
          <div className="font-mono text-sm font-bold text-emerald-400">{solvedCount}</div>
          <div className="text-[10px] text-vault-textDim">Solved</div>
        </div>
        <div className="rounded-lg border border-vault-border bg-vault-card py-2">
          <div className="font-mono text-sm font-bold text-cyan-400">{dueCount}</div>
          <div className="text-[10px] text-vault-textDim">Due Rev</div>
        </div>
      </div>

      {/* Active Problem Detector */}
      <div className="mt-3 rounded-xl border border-vault-border bg-vault-card p-3 space-y-2.5">
        {detected ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <PlatformBadge platform={detected.platform} />
                <DifficultyBadge difficulty={detected.difficulty} rating={detected.rating} />
              </div>
              <span className="font-mono text-[10px] text-vault-textDim">{detected.platformProblemId}</span>
            </div>
            <div className="line-clamp-2 text-xs font-semibold text-vault-text">{detected.title}</div>
            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                existing
                  ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                  : 'bg-vault-accent text-white hover:bg-vault-accentHover'
              }`}
            >
              {existing ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              {existing ? 'Bookmarked in Vault' : 'Save Problem to Vault'}
            </button>
            <form onSubmit={handleSaveNote} className="space-y-1.5 pt-1">
              <textarea
                rows={2}
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="Quick intuition or observation..."
                className="vault-input py-1.5 text-[11px]"
              />
              <button type="submit" disabled={!quickNote.trim()} className="vault-btn-secondary w-full py-1 text-[11px]">
                <Plus className="h-3 w-3" /> Save Quick Note
              </button>
            </form>
          </>
        ) : (
          <div className="py-2 text-center">
            <p className="text-xs text-vault-textMuted">Open any LeetCode or Codeforces problem page for one-click capture.</p>
          </div>
        )}
      </div>

      {feedback && (
        <div className="mt-2 rounded-md bg-vault-accentSoft px-2.5 py-1 text-center text-[11px] font-medium text-vault-accent">
          {feedback}
        </div>
      )}

      {/* Footer Quick Actions */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <button type="button" onClick={openRandom} className="vault-btn-secondary flex-1 py-1.5 text-[11px]">
          <Shuffle className="h-3 w-3 text-cyan-400" /> Random
        </button>
        <button type="button" onClick={openDashboard} className="vault-btn-secondary flex-1 py-1.5 text-[11px]">
          <RotateCcw className="h-3 w-3 text-violet-400" /> Review Queue
        </button>
        <button type="button" onClick={openDashboard} className="vault-btn-ghost p-1.5" title="Open Dashboard">
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
