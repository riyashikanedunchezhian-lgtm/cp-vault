import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Problem, Revision, Topic } from '@/types';
import { db } from '@/database/db';
import { computeTopicMastery } from '@/analytics/engine';

interface TopicsPageProps {
  topics: Topic[];
  problems: Problem[];
  revisions: Revision[];
}

export const TopicsPage: React.FC<TopicsPageProps> = ({ topics, problems, revisions }) => {
  const [filterCategory, setFilterCategory] = useState('All');
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicCat, setNewTopicCat] = useState('Custom');

  const rows = useMemo(() => computeTopicMastery(topics, problems, revisions), [topics, problems, revisions]);
  const categories = useMemo(() => ['All', ...Array.from(new Set(rows.map((r) => r.category)))], [rows]);

  const filtered = rows.filter((r) => filterCategory === 'All' || r.category === filterCategory);
  const chartData = rows.filter((r) => r.total > 0 || r.masteryScore > 0).sort((a, b) => b.masteryScore - a.masteryScore).slice(0, 12);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newTopicName.trim();
    if (!name) return;
    await db.topics.put({
      id: `topic:custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name,
      category: newTopicCat.trim() || 'Custom',
      isCustom: true,
      manualMasteryOverride: null,
      updatedAt: new Date().toISOString(),
    });
    setNewTopicName('');
  };

  const handleOverride = async (topicId: string, val: string) => {
    const num = val === '' ? null : Math.max(0, Math.min(100, Number(val)));
    await db.topics.update(topicId, { manualMasteryOverride: num, updatedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Topic Mastery</h1>
          <p className="text-xs text-vault-textMuted">
            Transparent scoring: 40 pts solve volume (10+ problems) · 20 pts completion ratio · 25 pts confidence · 15 pts revision retention.
          </p>
        </div>
        <form onSubmit={handleAddCustom} className="flex items-center gap-2">
          <input
            type="text"
            value={newTopicName}
            onChange={(e) => setNewTopicName(e.target.value)}
            placeholder="Custom topic..."
            className="vault-input w-40 py-1.5 text-xs"
            required
          />
          <button type="submit" className="vault-btn-primary py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </form>
      </div>

      {chartData.length > 0 && (
        <div className="vault-card p-5">
          <h2 className="mb-3 text-sm font-semibold text-vault-text">Active Topic Mastery Visualization</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke="#262B36" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} />
                <YAxis type="category" dataKey="topic" width={120} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#10131A', border: '1px solid #262B36', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="masteryScore" name="Mastery Score" fill="#8B5CF6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
              filterCategory === cat
                ? 'border-vault-accent bg-vault-accentSoft text-vault-text'
                : 'border-vault-border bg-vault-card text-vault-textMuted hover:text-vault-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="vault-card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-vault-border bg-vault-bg/50 text-[11px] uppercase tracking-wider text-vault-textDim">
            <tr>
              <th className="px-4 py-2.5">Topic</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Bookmarked</th>
              <th className="px-3 py-2.5">Solved</th>
              <th className="px-3 py-2.5">Attempted</th>
              <th className="px-3 py-2.5">Rev Due</th>
              <th className="px-3 py-2.5">Conf.</th>
              <th className="px-3 py-2.5">Level</th>
              <th className="px-3 py-2.5">Mastery</th>
              <th className="px-3 py-2.5">Override</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-vault-borderSubtle">
            {filtered.map((r) => (
              <tr key={r.topicId} className="hover:bg-vault-cardHover/50">
                <td className="px-4 py-2.5 font-medium text-vault-text">{r.topic}</td>
                <td className="px-3 py-2.5 text-vault-textDim">{r.category}</td>
                <td className="px-3 py-2.5 font-mono text-vault-textMuted">{r.total}</td>
                <td className="px-3 py-2.5 font-mono text-emerald-400">{r.solved}</td>
                <td className="px-3 py-2.5 font-mono text-amber-400">{r.attempted}</td>
                <td className="px-3 py-2.5 font-mono text-rose-400">{r.revisionDue}</td>
                <td className="px-3 py-2.5 font-mono text-vault-textMuted">{r.avgConfidence || '—'}</td>
                <td className="px-3 py-2.5">
                  <span className="rounded bg-vault-bg px-2 py-0.5 text-[10px] text-vault-textMuted">{r.masteryLevel}</span>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-vault-bg">
                      <div className="h-full rounded-full bg-vault-accent" style={{ width: `${r.masteryScore}%` }} />
                    </div>
                    <span className="font-mono text-[11px]">{r.masteryScore}%</span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Auto"
                    defaultValue={r.isManualOverride ? r.masteryScore : ''}
                    onBlur={(e) => handleOverride(r.topicId, e.target.value)}
                    className="vault-input w-16 py-0.5 text-[11px] font-mono"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
