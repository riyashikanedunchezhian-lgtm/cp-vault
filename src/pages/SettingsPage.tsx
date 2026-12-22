import React, { useState } from 'react';
import type { AccentColor, DensityMode, ThemeMode, UserSettings } from '@/types';
import { ACCENT_OPTIONS, APP_VERSION } from '@/utils/constants';

interface SettingsPageProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ settings, onUpdateSettings }) => {
  const [intervalsInput, setIntervalsInput] = useState(settings.defaultIntervals.join(', '));
  const [savedToast, setSavedToast] = useState('');

  const flash = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 1800);
  };

  const handleSaveIntervals = async () => {
    const parsed = intervalsInput
      .split(',')
      .map((s) => Math.max(1, Math.round(Number(s.trim()))))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (parsed.length === 0) return;
    await onUpdateSettings({ defaultIntervals: parsed });
    flash('Revision intervals saved');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Settings</h1>
          <p className="text-xs text-vault-textMuted">Customize theme, accent colors, density, goals, and intervals.</p>
        </div>
        {savedToast && (
          <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-400">{savedToast}</span>
        )}
      </div>

      {/* Appearance */}
      <div className="vault-card space-y-4 p-5">
        <h2 className="text-sm font-semibold text-vault-text">Appearance</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-vault-textMuted">Theme</label>
            <div className="flex gap-2">
              {(['dark', 'light', 'system'] as ThemeMode[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t })}
                  className={`flex-1 rounded-lg border py-1.5 text-xs font-medium capitalize ${
                    settings.theme === t
                      ? 'border-vault-accent bg-vault-accentSoft text-vault-text'
                      : 'border-vault-border bg-vault-bg text-vault-textMuted'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-vault-textMuted">Density</label>
            <div className="flex gap-2">
              {(['comfortable', 'compact'] as DensityMode[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdateSettings({ density: d })}
                  className={`flex-1 rounded-lg border py-1.5 text-xs font-medium capitalize ${
                    settings.density === d
                      ? 'border-vault-accent bg-vault-accentSoft text-vault-text'
                      : 'border-vault-border bg-vault-bg text-vault-textMuted'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-vault-textMuted">Accent Color</label>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ accent: opt.id as AccentColor })}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                  settings.accent === opt.id
                    ? 'border-vault-accent bg-vault-accentSoft text-vault-text'
                    : 'border-vault-border bg-vault-bg text-vault-textMuted'
                }`}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: opt.hex }} />
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Goals */}
      <div className="vault-card space-y-4 p-5">
        <h2 className="text-sm font-semibold text-vault-text">Study & Focus Goals</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] text-vault-textMuted">Daily Problems</label>
            <input
              type="number"
              min={1}
              value={settings.dailyGoalProblems}
              onChange={(e) => onUpdateSettings({ dailyGoalProblems: Math.max(1, Number(e.target.value)) })}
              className="vault-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-vault-textMuted">Weekly Problems</label>
            <input
              type="number"
              min={1}
              value={settings.weeklyGoalProblems}
              onChange={(e) => onUpdateSettings({ weeklyGoalProblems: Math.max(1, Number(e.target.value)) })}
              className="vault-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-vault-textMuted">Monthly Problems</label>
            <input
              type="number"
              min={1}
              value={settings.monthlyGoalProblems}
              onChange={(e) => onUpdateSettings({ monthlyGoalProblems: Math.max(1, Number(e.target.value)) })}
              className="vault-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-vault-textMuted">Focus (min/day)</label>
            <input
              type="number"
              min={10}
              value={settings.dailyFocusMinutesGoal}
              onChange={(e) => onUpdateSettings({ dailyFocusMinutesGoal: Math.max(10, Number(e.target.value)) })}
              className="vault-input py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Spaced Repetition */}
      <div className="vault-card space-y-3 p-5">
        <h2 className="text-sm font-semibold text-vault-text">Spaced Repetition Intervals (days)</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={intervalsInput}
            onChange={(e) => setIntervalsInput(e.target.value)}
            placeholder="1, 3, 7, 14, 30"
            className="vault-input py-1.5 font-mono text-xs"
          />
          <button type="button" onClick={handleSaveIntervals} className="vault-btn-primary py-1.5 text-xs">
            Save
          </button>
        </div>
      </div>

      {/* Shortcuts */}
      <div className="vault-card space-y-2.5 p-5">
        <h2 className="text-sm font-semibold text-vault-text">Keyboard Shortcuts</h2>
        <div className="divide-y divide-vault-borderSubtle text-xs">
          <div className="flex items-center justify-between py-2">
            <span className="text-vault-textMuted">Command Palette / Universal Search</span>
            <span className="kbd">Ctrl / ⌘ + K</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-vault-textMuted">Quick Add Problem</span>
            <span className="kbd">Ctrl / ⌘ + Shift + A</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-vault-textMuted">Open Dashboard (Extension global)</span>
            <span className="kbd">Ctrl / ⌘ + Shift + V</span>
          </div>
        </div>
        <p className="pt-1 text-[11px] text-vault-textDim">CP Vault v{APP_VERSION} · Local-first, zero tracking, zero ads.</p>
      </div>
    </div>
  );
};
