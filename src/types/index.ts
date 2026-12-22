export type Platform = 'leetcode' | 'codeforces' | 'other';

export type ProblemStatus = 'todo' | 'attempted' | 'solved' | 'revisit' | 'abandoned';

export type Priority = 'low' | 'medium' | 'high' | 'critical';

export type DifficultyLabel = 'Easy' | 'Medium' | 'Hard' | 'Unrated' | string;

export type CodeLanguage = 'cpp' | 'python' | 'java' | 'javascript';

export type ThemeMode = 'dark' | 'light' | 'system';

export type AccentColor = 'violet' | 'cyan' | 'indigo' | 'emerald' | 'rose';

export type DensityMode = 'compact' | 'comfortable';

export type RevisionRating = 'easy' | 'hard' | 'hints' | 'forgot';

export interface Problem {
  id: string; // stable deterministic id: `${platform}:${platformProblemId}`
  platform: Platform;
  platformProblemId: string; // e.g., 'two-sum' or '1900A'
  title: string;
  url: string;
  difficulty: DifficultyLabel;
  rating?: number; // Codeforces numeric rating e.g., 1400
  tags: string[];
  contestName?: string;
  contestId?: string;
  status: ProblemStatus;
  priority: Priority;
  confidence: number; // 0..5
  collectionIds: string[];
  prerequisiteIds: string[];
  relatedIds: string[];
  timeSpentMinutes: number;
  dateBookmarked: string; // ISO
  lastVisitedAt?: string; // ISO
  solvedAt?: string; // ISO
  updatedAt: string; // ISO
  isFavorite?: boolean;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  color: string;
  parentId?: string | null; // nested collections
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  createdAt: string;
}

export interface Solution {
  id: string;
  problemId: string;
  title: string;
  language: CodeLanguage;
  code: string;
  timeComplexity: string;
  spaceComplexity: string;
  githubUrl?: string;
  approach?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  problemId: string;
  intuition: string;
  bruteForce: string;
  optimized: string;
  algorithm: string;
  dataStructures: string;
  timeComplexity: string;
  spaceComplexity: string;
  observations: string;
  edgeCases: string;
  mistakes: string;
  lessonsLearned: string;
  personalHints: string;
  markdownNotes: string;
  updatedAt: string;
}

export interface Revision {
  id: string;
  problemId: string;
  intervalIndex: number; // index into customIntervals
  intervalDays: number;
  dueDate: string; // YYYY-MM-DD local date key
  lastReviewedAt?: string; // ISO
  reviewCount: number;
  streak: number;
  successCount: number;
  lapseCount: number;
  easeFactor: number; // SM-2 inspired factor, default 2.5
  status: 'scheduled' | 'completed' | 'paused';
  lastRating?: RevisionRating;
  customIntervals: number[];
  history: Array<{
    date: string; // ISO
    rating: RevisionRating;
    previousIntervalDays: number;
    nextIntervalDays: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface StudyPlan {
  id: string;
  name: string;
  description: string;
  topicFocus: string[];
  dailyGoalProblems: number;
  weeklyGoalProblems: number;
  monthlyGoalProblems: number;
  dailyFocusMinutesGoal: number;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudyTask {
  id: string;
  planId?: string;
  title: string;
  problemId?: string;
  topic?: string;
  scheduledDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
  notes?: string;
  order: number;
  createdAt: string;
}

export interface DailyNote {
  date: string; // YYYY-MM-DD (primary key)
  content: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  problemId?: string;
  topic?: string;
  mode: 'stopwatch' | 'pomodoro';
  durationSeconds: number;
  targetSeconds: number;
  startedAt: string;
  endedAt: string;
  notes: string;
  dateKey: string; // YYYY-MM-DD
}

export interface Contest {
  id: string;
  platform: Platform;
  externalId?: string;
  name: string;
  url?: string;
  startTime?: string; // ISO
  durationMinutes: number;
  type: 'bookmarked' | 'virtual' | 'participated';
  rank?: number;
  ratingBefore?: number;
  ratingAfter?: number;
  delta?: number;
  problems: Array<{
    label: string; // e.g., A, B, C
    problemId?: string;
    title: string;
    url?: string;
    solved: boolean;
    upsolved: boolean;
    attempts: number;
    timeMinutes?: number;
  }>;
  performanceNotes: string;
  timeManagementNotes: string;
  goals: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContestAttempt {
  id: string;
  name: string;
  problemIds: string[];
  durationMinutes: number;
  startedAt: string;
  endedAt?: string;
  results: Record<
    string,
    {
      attempts: number;
      solved: boolean;
      confidence: number;
      solvedAtMinutes?: number;
    }
  >;
  notes: string;
  completed: boolean;
}

export interface Topic {
  id: string;
  name: string;
  category: string;
  isCustom?: boolean;
  manualConfidence?: number; // 0..5 user override
  manualMasteryOverride?: number | null; // 0..100 optional
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  type:
    | 'bookmark_added'
    | 'status_changed'
    | 'problem_solved'
    | 'note_updated'
    | 'revision_completed'
    | 'focus_completed'
    | 'contest_completed'
    | 'task_completed';
  problemId?: string;
  topic?: string;
  meta?: Record<string, string | number | boolean>;
  timestamp: string; // ISO
  dateKey: string; // YYYY-MM-DD
}

export interface UserSettings {
  theme: ThemeMode;
  accent: AccentColor;
  density: DensityMode;
  defaultIntervals: number[];
  dailyGoalProblems: number;
  weeklyGoalProblems: number;
  monthlyGoalProblems: number;
  dailyFocusMinutesGoal: number;
  pomodoroMinutes: number;
  breakMinutes: number;
  onboardingCompleted: boolean;
  lastBackupAt?: string;
  shortcuts: {
    commandPalette: string;
    quickAdd: string;
    toggleTheme: string;
  };
  version: string;
}

export interface ExtractedProblemMetadata {
  platform: Platform;
  platformProblemId: string;
  title: string;
  url: string;
  difficulty: DifficultyLabel;
  rating?: number;
  tags: string[];
  contestName?: string;
  contestId?: string;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'CP Vault';
  encrypted?: boolean;
  data: {
    problems: Problem[];
    collections: Collection[];
    tags: Tag[];
    notes: Note[];
    solutions: Solution[];
    revisions: Revision[];
    studyPlans: StudyPlan[];
    studyTasks: StudyTask[];
    dailyNotes: DailyNote[];
    focusSessions: FocusSession[];
    contests: Contest[];
    contestAttempts: ContestAttempt[];
    topics: Topic[];
    activityEvents: ActivityEvent[];
    settings?: UserSettings;
  };
}

export type PageRoute =
  | 'onboarding'
  | 'overview'
  | 'problems'
  | 'problem-detail'
  | 'collections'
  | 'knowledge-vault'
  | 'revisions'
  | 'planner'
  | 'contests'
  | 'virtual-contest'
  | 'practice'
  | 'topics'
  | 'analytics'
  | 'focus'
  | 'settings'
  | 'data-management';
