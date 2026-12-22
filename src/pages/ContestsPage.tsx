import React, { useState } from 'react';
import { Globe, Plus, Trash2, Trophy } from 'lucide-react';
import type { Contest, Platform } from '@/types';
import { db } from '@/database/db';
import { fetchUpcomingCodeforcesContests, type CodeforcesContestInfo } from '@/integrations/codeforces';
import { formatShortDate } from '@/utils/date';
import { createUid } from '@/utils/id';
import { PlatformBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/EmptyState';

interface ContestsPageProps {
  contests: Contest[];
}

export const ContestsPage: React.FC<ContestsPageProps> = ({ contests }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<Platform>('codeforces');
  const [type, setType] = useState<Contest['type']>('participated');
  const [rank, setRank] = useState('');
  const [ratingBefore, setRatingBefore] = useState('');
  const [ratingAfter, setRatingAfter] = useState('');
  const [duration, setDuration] = useState('120');
  const [notes, setNotes] = useState('');
  const [timeNotes, setTimeNotes] = useState('');
  const [upcoming, setUpcoming] = useState<CodeforcesContestInfo[] | null>(null);
  const [loadingUpcoming, setLoadingUpcoming] = useState(false);
  const [upcomingErr, setUpcomingErr] = useState('');

  const handleLoadUpcoming = async () => {
    setLoadingUpcoming(true);
    setUpcomingErr('');
    const list = await fetchUpcomingCodeforcesContests();
    setLoadingUpcoming(false);
    if (!list) {
      setUpcomingErr('Could not reach the public Codeforces API right now. You can add contests manually below.');
    } else {
      setUpcoming(list);
    }
  };

  const handleBookmarkUpcoming = async (c: CodeforcesContestInfo) => {
    const now = new Date().toISOString();
    await db.contests.put({
      id: `cf-contest-${c.id}`,
      platform: 'codeforces',
      externalId: String(c.id),
      name: c.name,
      url: `https://codeforces.com/contest/${c.id}`,
      startTime: c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000).toISOString() : undefined,
      durationMinutes: Math.round(c.durationSeconds / 60),
      type: 'bookmarked',
      problems: [],
      performanceNotes: '',
      timeManagementNotes: '',
      goals: '',
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const rb = ratingBefore.trim() ? Number(ratingBefore) : undefined;
    const ra = ratingAfter.trim() ? Number(ratingAfter) : undefined;
    const now = new Date().toISOString();
    await db.contests.add({
      id: createUid('cnt'),
      platform,
      name: name.trim(),
      durationMinutes: Number(duration) || 120,
      type,
      rank: rank.trim() ? Number(rank) : undefined,
      ratingBefore: rb,
      ratingAfter: ra,
      delta: rb !== undefined && ra !== undefined ? ra - rb : undefined,
      problems: [],
      performanceNotes: notes.trim(),
      timeManagementNotes: timeNotes.trim(),
      goals: '',
      createdAt: now,
      updatedAt: now,
    });
    setName('');
    setRank('');
    setRatingBefore('');
    setRatingAfter('');
    setNotes('');
    setTimeNotes('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Contest Arena</h1>
          <p className="text-xs text-vault-textMuted">
            Bookmark contests, log manual rating history, and write post-contest analysis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleLoadUpcoming} disabled={loadingUpcoming} className="vault-btn-secondary text-xs">
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            {loadingUpcoming ? 'Fetching...' : 'Discover CF Contests'}
          </button>
          <button type="button" onClick={() => setShowAdd((v) => !v)} className="vault-btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" /> Log Contest
          </button>
        </div>
      </div>

      {upcomingErr && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          {upcomingErr}
        </div>
      )}

      {upcoming && upcoming.length > 0 && (
        <div className="vault-card p-4 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-vault-textDim">
            Upcoming Codeforces Contests (Public API)
          </h2>
          <div className="divide-y divide-vault-borderSubtle">
            {upcoming.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                <div>
                  <div className="font-medium text-vault-text">{c.name}</div>
                  <div className="text-[11px] text-vault-textDim">
                    {c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000).toLocaleString() : 'TBD'} · {Math.round(c.durationSeconds / 60)} min
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleBookmarkUpcoming(c)}
                  className="vault-btn-secondary py-1 text-xs"
                >
                  Bookmark
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAddManual} className="vault-card space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Contest name" className="vault-input sm:col-span-2 text-xs" required />
            <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} className="vault-input text-xs">
              <option value="codeforces">Codeforces</option>
              <option value="leetcode">LeetCode</option>
              <option value="other">Other</option>
            </select>
            <select value={type} onChange={(e) => setType(e.target.value as Contest['type'])} className="vault-input text-xs">
              <option value="participated">Participated</option>
              <option value="virtual">Virtual</option>
              <option value="bookmarked">Bookmarked</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input type="number" value={rank} onChange={(e) => setRank(e.target.value)} placeholder="Rank (optional)" className="vault-input text-xs" />
            <input type="number" value={ratingBefore} onChange={(e) => setRatingBefore(e.target.value)} placeholder="Rating before" className="vault-input text-xs" />
            <input type="number" value={ratingAfter} onChange={(e) => setRatingAfter(e.target.value)} placeholder="Rating after" className="vault-input text-xs" />
            <input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Duration (min)" className="vault-input text-xs" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Post-contest analysis & lessons..." className="vault-input text-xs" />
            <textarea rows={2} value={timeNotes} onChange={(e) => setTimeNotes(e.target.value)} placeholder="Time management notes..." className="vault-input text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="vault-btn-secondary py-1.5 text-xs">Cancel</button>
            <button type="submit" className="vault-btn-primary py-1.5 text-xs">Save Contest</button>
          </div>
        </form>
      )}

      {contests.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No contests logged yet"
          description="Discover upcoming Codeforces contests via the official public API, or log your own contest participation and rating entries manually."
          actionLabel="Log First Contest"
          onAction={() => setShowAdd(true)}
        />
      ) : (
        <div className="space-y-3">
          {contests.map((c) => (
            <div key={c.id} className="vault-card p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlatformBadge platform={c.platform} />
                  <span className="text-sm font-semibold text-vault-text">{c.name}</span>
                  <span className="rounded bg-vault-bg px-1.5 py-0.5 text-[10px] capitalize text-vault-textDim">{c.type}</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  {typeof c.rank === 'number' && <span className="text-vault-textMuted">Rank #{c.rank}</span>}
                  {typeof c.ratingAfter === 'number' && (
                    <span className="font-mono font-semibold text-vault-text">
                      {c.ratingAfter}
                      {typeof c.delta === 'number' && (
                        <span className={`ml-1 ${c.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          ({c.delta >= 0 ? '+' : ''}{c.delta})
                        </span>
                      )}
                    </span>
                  )}
                  <button type="button" onClick={() => db.contests.delete(c.id)} className="text-vault-textDim hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-vault-textDim">
                {c.startTime ? formatShortDate(c.startTime) : formatShortDate(c.createdAt)} · {c.durationMinutes} min
              </div>
              {(c.performanceNotes || c.timeManagementNotes) && (
                <div className="grid grid-cols-1 gap-2 pt-1 text-xs text-vault-textMuted sm:grid-cols-2">
                  {c.performanceNotes && <p className="rounded bg-vault-bg/60 p-2">{c.performanceNotes}</p>}
                  {c.timeManagementNotes && <p className="rounded bg-vault-bg/60 p-2">{c.timeManagementNotes}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
