import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Pause, Play, RotateCcw, Save } from 'lucide-react';
import type { FocusSession, Problem } from '@/types';
import { db } from '@/database/db';
import { computeFocusAnalytics } from '@/analytics/engine';
import { logActivity } from '@/services/problems';
import { formatDuration, formatMinutesHuman, formatShortDate, toLocalDateKey } from '@/utils/date';
import { createUid } from '@/utils/id';

interface FocusModePageProps {
  problems: Problem[];
  sessions: FocusSession[];
  pomodoroMinutes: number;
  dailyFocusGoal: number;
}

export const FocusModePage: React.FC<FocusModePageProps> = ({
  problems,
  sessions,
  pomodoroMinutes,
  dailyFocusGoal,
}) => {
  const [mode, setMode] = useState<'pomodoro' | 'stopwatch'>('pomodoro');
  const [targetMin, setTargetMin] = useState(pomodoroMinutes || 25);
  const [seconds, setSeconds] = useState((pomodoroMinutes || 25) * 60);
  const [running, setRunning] = useState(false);
  const [linkedProblemId, setLinkedProblemId] = useState('');
  const [notes, setNotes] = useState('');
  const startedAtRef = useRef<string | null>(null);
  const elapsedRef = useRef(0);

  const stats = useMemo(() => computeFocusAnalytics(sessions), [sessions]);
  const todayKey = toLocalDateKey();
  const todayMinutes = stats.byDate.get(todayKey) || 0;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      if (mode === 'stopwatch') {
        setSeconds((s) => s + 1);
      } else {
        setSeconds((s) => {
          if (s <= 1) {
            setRunning(false);
            return 0;
          }
          return s - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode]);

  const switchMode = (next: 'pomodoro' | 'stopwatch') => {
    setRunning(false);
    setMode(next);
    elapsedRef.current = 0;
    startedAtRef.current = null;
    setSeconds(next === 'pomodoro' ? targetMin * 60 : 0);
  };

  const toggleRun = () => {
    if (!running && !startedAtRef.current) startedAtRef.current = new Date().toISOString();
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    elapsedRef.current = 0;
    startedAtRef.current = null;
    setSeconds(mode === 'pomodoro' ? targetMin * 60 : 0);
  };

  const handleSaveSession = async () => {
    const dur = elapsedRef.current;
    if (dur < 5) return;
    const prob = problems.find((p) => p.id === linkedProblemId);
    const now = new Date().toISOString();
    await db.focusSessions.add({
      id: createUid('foc'),
      problemId: prob?.id,
      topic: prob?.tags[0] || 'General',
      mode,
      durationSeconds: dur,
      targetSeconds: mode === 'pomodoro' ? targetMin * 60 : dur,
      startedAt: startedAtRef.current || now,
      endedAt: now,
      notes: notes.trim(),
      dateKey: todayKey,
    });
    if (prob) {
      await db.problems.update(prob.id, {
        timeSpentMinutes: (prob.timeSpentMinutes || 0) + Math.round(dur / 60),
      });
    }
    await logActivity({ type: 'focus_completed', problemId: prob?.id, topic: prob?.tags[0] });
    setNotes('');
    handleReset();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Focus Mode</h1>
          <p className="text-xs text-vault-textMuted">Distraction-free stopwatch and Pomodoro timer linked to problems.</p>
        </div>
        <div className="flex gap-1.5 rounded-lg border border-vault-border bg-vault-card p-1">
          <button
            type="button"
            onClick={() => switchMode('pomodoro')}
            className={`rounded-md px-3 py-1 text-xs font-medium ${mode === 'pomodoro' ? 'bg-vault-accentSoft text-vault-text' : 'text-vault-textMuted'}`}
          >
            Pomodoro
          </button>
          <button
            type="button"
            onClick={() => switchMode('stopwatch')}
            className={`rounded-md px-3 py-1 text-xs font-medium ${mode === 'stopwatch' ? 'bg-vault-accentSoft text-vault-text' : 'text-vault-textMuted'}`}
          >
            Stopwatch
          </button>
        </div>
      </div>

      {/* Timer Surface */}
      <div className="vault-card flex flex-col items-center p-8 text-center">
        <div className="font-mono text-6xl font-bold tracking-tight text-vault-text sm:text-7xl">
          {formatDuration(seconds)}
        </div>

        {mode === 'pomodoro' && !running && (
          <div className="mt-4 flex items-center gap-2 text-xs text-vault-textMuted">
            <span>Duration (min):</span>
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setTargetMin(m);
                  setSeconds(m * 60);
                }}
                className={`rounded-md border px-2 py-0.5 font-mono ${targetMin === m ? 'border-vault-accent bg-vault-accentSoft text-vault-text' : 'border-vault-border bg-vault-bg'}`}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" onClick={toggleRun} className="vault-btn-primary px-6 py-2.5">
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button type="button" onClick={handleReset} className="vault-btn-secondary py-2.5">
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSaveSession}
            disabled={elapsedRef.current < 5}
            className="vault-btn-secondary py-2.5"
          >
            <Save className="h-4 w-4 text-emerald-400" /> Save Session
          </button>
        </div>

        <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            value={linkedProblemId}
            onChange={(e) => setLinkedProblemId(e.target.value)}
            className="vault-input py-1.5 text-xs"
          >
            <option value="">Optional: Link to a problem</option>
            {problems.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Session notes..."
            className="vault-input py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="vault-card p-4">
          <div className="text-xs text-vault-textMuted">Today</div>
          <div className="mt-1 text-xl font-bold text-cyan-400">{todayMinutes}m / {dailyFocusGoal}m</div>
        </div>
        <div className="vault-card p-4">
          <div className="text-xs text-vault-textMuted">Total Focus</div>
          <div className="mt-1 text-xl font-bold text-vault-text">{formatMinutesHuman(stats.totalMinutes)}</div>
        </div>
        <div className="vault-card p-4">
          <div className="text-xs text-vault-textMuted">Sessions Logged</div>
          <div className="mt-1 text-xl font-bold text-vault-text">{stats.sessionCount}</div>
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="vault-card p-4 space-y-2">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-vault-textDim">
            <Clock className="h-3.5 w-3.5" /> Recent Sessions
          </h2>
          <div className="divide-y divide-vault-borderSubtle">
            {[...sessions].reverse().slice(0, 8).map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 text-xs">
                <div>
                  <span className="font-medium text-vault-text">{s.topic || 'General'}</span>
                  {s.notes && <span className="ml-2 text-vault-textDim">— {s.notes}</span>}
                  <div className="text-[11px] text-vault-textDim">{formatShortDate(s.startedAt)} · {s.mode}</div>
                </div>
                <span className="font-mono text-vault-accent">{formatDuration(s.durationSeconds)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
