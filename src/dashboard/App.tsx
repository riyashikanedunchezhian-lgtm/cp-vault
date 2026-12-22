import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { PageRoute, UserSettings } from '@/types';
import { db, ensureDefaultSeeds } from '@/database/db';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import { applyThemeAndDensity, loadSettings, saveSettings } from '@/storage/settings';
import { downloadTextFile, exportBackupPayload, getStorageEstimate } from '@/storage/backup';
import { pickRandomUnsolved } from '@/services/problems';
import { bucketRevisions } from '@/revision/engine';
import { toLocalDateKey } from '@/utils/date';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopHeader } from '@/components/layout/TopHeader';
import { QuickAddProblemModal } from '@/components/modals/QuickAddProblemModal';
import { CommandPalette } from '@/components/modals/CommandPalette';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { OverviewPage } from '@/pages/OverviewPage';
import { ProblemsPage } from '@/pages/ProblemsPage';
import { ProblemDetailPage } from '@/pages/ProblemDetailPage';
import { CollectionsPage } from '@/pages/CollectionsPage';
import { KnowledgeVaultPage } from '@/pages/KnowledgeVaultPage';
import { RevisionQueuePage } from '@/pages/RevisionQueuePage';
import { StudyPlannerPage } from '@/pages/StudyPlannerPage';
import { ContestsPage } from '@/pages/ContestsPage';
import { VirtualContestPage } from '@/pages/VirtualContestPage';
import { PracticeModePage } from '@/pages/PracticeModePage';
import { TopicsPage } from '@/pages/TopicsPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { FocusModePage } from '@/pages/FocusModePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { DataManagementPage } from '@/pages/DataManagementPage';

export const DashboardApp: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [activePage, setActivePage] = useState<PageRoute>('overview');
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [storageLabel, setStorageLabel] = useState('—');

  // Initialize seeds & settings
  useEffect(() => {
    (async () => {
      await ensureDefaultSeeds();
      const s = await loadSettings();
      setSettings(s);
      applyThemeAndDensity(s);
      if (!s.onboardingCompleted) {
        setActivePage('onboarding');
      }
      const est = await getStorageEstimate();
      setStorageLabel(
        est.usedBytes < 1024 * 1024
          ? `${(est.usedBytes / 1024).toFixed(0)} KB`
          : `${(est.usedBytes / (1024 * 1024)).toFixed(1)} MB`
      );
      setReady(true);
    })();
  }, []);

  // Reactive IndexedDB queries
  const problems = useLiveQuery(() => db.problems.toArray(), [], []);
  const collections = useLiveQuery(() => db.collections.toArray(), [], []);
  const notes = useLiveQuery(() => db.notes.toArray(), [], []);
  const solutions = useLiveQuery(() => db.solutions.toArray(), [], []);
  const revisions = useLiveQuery(() => db.revisions.toArray(), [], []);
  const studyPlans = useLiveQuery(() => db.studyPlans.toArray(), [], []);
  const studyTasks = useLiveQuery(() => db.studyTasks.toArray(), [], []);
  const dailyNotes = useLiveQuery(() => db.dailyNotes.toArray(), [], []);
  const focusSessions = useLiveQuery(() => db.focusSessions.toArray(), [], []);
  const contests = useLiveQuery(() => db.contests.toArray(), [], []);
  const contestAttempts = useLiveQuery(() => db.contestAttempts.toArray(), [], []);
  const topics = useLiveQuery(() => db.topics.toArray(), [], []);
  const events = useLiveQuery(() => db.activityEvents.toArray(), [], []);

  const dueRevisionsCount = useMemo(() => bucketRevisions(revisions).totalDue, [revisions]);

  const handleUpdateSettings = useCallback(async (patch: Partial<UserSettings>) => {
    const next = await saveSettings(patch);
    setSettings(next);
    applyThemeAndDensity(next);
  }, []);

  const handleToggleTheme = useCallback(() => {
    const nextTheme = settings.theme === 'light' ? 'dark' : 'light';
    void handleUpdateSettings({ theme: nextTheme });
  }, [settings.theme, handleUpdateSettings]);

  const handleNavigate = useCallback((page: PageRoute, problemId?: string) => {
    if (problemId) setActiveProblemId(problemId);
    setActivePage(page);
  }, []);

  const handleOpenProblem = useCallback((id: string) => {
    setActiveProblemId(id);
    setActivePage('problem-detail');
  }, []);

  const handleRandomUnsolved = useCallback(() => {
    const p = pickRandomUnsolved(problems);
    if (p) handleOpenProblem(p.id);
    else setActivePage('problems');
  }, [problems, handleOpenProblem]);

  const handleExportJson = useCallback(async () => {
    const payload = await exportBackupPayload();
    downloadTextFile(`cp-vault-backup-${toLocalDateKey()}.json`, JSON.stringify(payload, null, 2));
    await handleUpdateSettings({ lastBackupAt: new Date().toISOString() });
  }, [handleUpdateSettings]);

  // Global keyboard shortcuts inside dashboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setQuickAddOpen(true);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        handleToggleTheme();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleTheme]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-vault-bg text-xs text-vault-textMuted">
        Loading CP Vault...
      </div>
    );
  }

  const activeProblem = activeProblemId ? problems.find((p) => p.id === activeProblemId) : undefined;
  const problemSolutions = activeProblem ? solutions.filter((s) => s.problemId === activeProblem.id) : [];
  const problemRevision = activeProblem ? revisions.find((r) => r.problemId === activeProblem.id) : undefined;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-vault-bg text-vault-text">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        dueRevisionsCount={dueRevisionsCount}
        problemCount={problems.length}
        storageUsedLabel={storageLabel}
        lastBackupAt={settings.lastBackupAt}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          activePage={activePage}
          breadcrumbExtra={activePage === 'problem-detail' ? activeProblem?.title : undefined}
          dueRevisionsCount={dueRevisionsCount}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          onQuickAdd={() => setQuickAddOpen(true)}
          onNavigate={handleNavigate}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {activePage === 'onboarding' && (
              <OnboardingPage
                onComplete={() => {
                  void handleUpdateSettings({ onboardingCompleted: true });
                  setActivePage('overview');
                }}
                onQuickAdd={() => setQuickAddOpen(true)}
              />
            )}

            {activePage === 'overview' && (
              <OverviewPage
                problems={problems}
                revisions={revisions}
                events={events}
                focusSessions={focusSessions}
                studyTasks={studyTasks}
                dailyGoalProblems={settings.dailyGoalProblems}
                dailyFocusGoal={settings.dailyFocusMinutesGoal}
                onNavigate={handleNavigate}
                onQuickAdd={() => setQuickAddOpen(true)}
                onRandomUnsolved={handleRandomUnsolved}
              />
            )}

            {activePage === 'problems' && (
              <ProblemsPage
                problems={problems}
                collections={collections}
                onOpenProblem={handleOpenProblem}
                onQuickAdd={() => setQuickAddOpen(true)}
                onRandomUnsolved={handleRandomUnsolved}
              />
            )}

            {activePage === 'problem-detail' && activeProblem && (
              <ProblemDetailPage
                problem={activeProblem}
                allProblems={problems}
                collections={collections}
                solutions={problemSolutions}
                revision={problemRevision}
                onBack={() => setActivePage('problems')}
                onOpenProblem={handleOpenProblem}
              />
            )}

            {activePage === 'problem-detail' && !activeProblem && (
              <ProblemsPage
                problems={problems}
                collections={collections}
                onOpenProblem={handleOpenProblem}
                onQuickAdd={() => setQuickAddOpen(true)}
                onRandomUnsolved={handleRandomUnsolved}
              />
            )}

            {activePage === 'collections' && (
              <CollectionsPage
                collections={collections}
                problems={problems}
                onOpenProblem={handleOpenProblem}
              />
            )}

            {activePage === 'knowledge-vault' && (
              <KnowledgeVaultPage
                problems={problems}
                notes={notes}
                solutions={solutions}
                onOpenProblem={handleOpenProblem}
              />
            )}

            {activePage === 'revisions' && (
              <RevisionQueuePage
                problems={problems}
                revisions={revisions}
                defaultIntervals={settings.defaultIntervals}
                onOpenProblem={handleOpenProblem}
              />
            )}

            {activePage === 'planner' && (
              <StudyPlannerPage
                problems={problems}
                studyPlans={studyPlans}
                studyTasks={studyTasks}
                dailyNotes={dailyNotes}
                dailyGoalProblems={settings.dailyGoalProblems}
                weeklyGoalProblems={settings.weeklyGoalProblems}
                monthlyGoalProblems={settings.monthlyGoalProblems}
              />
            )}

            {activePage === 'contests' && <ContestsPage contests={contests} />}

            {activePage === 'virtual-contest' && (
              <VirtualContestPage problems={problems} attempts={contestAttempts} />
            )}

            {activePage === 'practice' && (
              <PracticeModePage
                problems={problems}
                topics={topics}
                revisions={revisions}
                onOpenProblem={handleOpenProblem}
              />
            )}

            {activePage === 'topics' && (
              <TopicsPage topics={topics} problems={problems} revisions={revisions} />
            )}

            {activePage === 'analytics' && (
              <AnalyticsPage
                problems={problems}
                revisions={revisions}
                events={events}
                focusSessions={focusSessions}
                studyTasks={studyTasks}
                topics={topics}
                contests={contests}
              />
            )}

            {activePage === 'focus' && (
              <FocusModePage
                problems={problems}
                sessions={focusSessions}
                pomodoroMinutes={settings.pomodoroMinutes}
                dailyFocusGoal={settings.dailyFocusMinutesGoal}
              />
            )}

            {activePage === 'settings' && (
              <SettingsPage settings={settings} onUpdateSettings={handleUpdateSettings} />
            )}

            {activePage === 'data-management' && (
              <DataManagementPage
                problems={problems}
                onBackupDone={() => void handleUpdateSettings({ lastBackupAt: new Date().toISOString() })}
              />
            )}
          </div>
        </main>
      </div>

      <QuickAddProblemModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        collections={collections}
        onAdded={(id) => handleOpenProblem(id)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        problems={problems}
        collections={collections}
        notes={notes}
        onNavigate={handleNavigate}
        onQuickAdd={() => setQuickAddOpen(true)}
        onRandomUnsolved={handleRandomUnsolved}
        onToggleTheme={handleToggleTheme}
        onExportJson={handleExportJson}
      />
    </div>
  );
};
