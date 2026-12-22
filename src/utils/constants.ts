import type { Platform, Priority, ProblemStatus, UserSettings } from '@/types';

export const APP_VERSION = '1.0.0';
export const DB_SCHEMA_VERSION = 1;

export const DEFAULT_REVISION_INTERVALS = [1, 3, 7, 14, 30];

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  accent: 'violet',
  density: 'comfortable',
  defaultIntervals: [...DEFAULT_REVISION_INTERVALS],
  dailyGoalProblems: 3,
  weeklyGoalProblems: 15,
  monthlyGoalProblems: 60,
  dailyFocusMinutesGoal: 90,
  pomodoroMinutes: 25,
  breakMinutes: 5,
  onboardingCompleted: false,
  shortcuts: {
    commandPalette: 'Mod+K',
    quickAdd: 'Mod+Shift+A',
    toggleTheme: 'Mod+Shift+L',
  },
  version: APP_VERSION,
};

export const DEFAULT_COLLECTIONS: Array<{ name: string; description: string; color: string }> = [
  { name: 'Must Solve', description: 'High-impact problems every competitor should master', color: '#8B5CF6' },
  { name: 'Revision', description: 'Problems queued for active recall and revisiting', color: '#22D3EE' },
  { name: 'Interview Preparation', description: 'Core patterns frequently tested in technical interviews', color: '#10B981' },
  { name: 'Contest Practice', description: 'Timed contest-style problems and upsolves', color: '#F59E0B' },
  { name: 'Important', description: 'Problems with crucial tricks or edge cases', color: '#F43F5E' },
  { name: 'Research', description: 'Deep algorithmic problems worth studying thoroughly', color: '#6366F1' },
  { name: 'Weak Topics', description: 'Targeted problems for strengthening weak areas', color: '#EC4899' },
];

export const BUILTIN_TOPICS: Array<{ name: string; category: string }> = [
  { name: 'Arrays', category: 'Foundations' },
  { name: 'Strings', category: 'Foundations' },
  { name: 'Hashing', category: 'Foundations' },
  { name: 'Two Pointers', category: 'Techniques' },
  { name: 'Sliding Window', category: 'Techniques' },
  { name: 'Prefix Sums', category: 'Techniques' },
  { name: 'Binary Search', category: 'Techniques' },
  { name: 'Sorting', category: 'Techniques' },
  { name: 'Greedy', category: 'Paradigms' },
  { name: 'Recursion', category: 'Paradigms' },
  { name: 'Backtracking', category: 'Paradigms' },
  { name: 'Stacks', category: 'Data Structures' },
  { name: 'Queues', category: 'Data Structures' },
  { name: 'Linked Lists', category: 'Data Structures' },
  { name: 'Trees', category: 'Data Structures' },
  { name: 'BST', category: 'Data Structures' },
  { name: 'Heaps', category: 'Data Structures' },
  { name: 'Graphs', category: 'Graphs' },
  { name: 'BFS', category: 'Graphs' },
  { name: 'DFS', category: 'Graphs' },
  { name: 'Shortest Paths', category: 'Graphs' },
  { name: 'MST', category: 'Graphs' },
  { name: 'Dynamic Programming', category: 'Paradigms' },
  { name: 'Bit Manipulation', category: 'Math & Bits' },
  { name: 'Tries', category: 'Advanced Structures' },
  { name: 'Segment Trees', category: 'Advanced Structures' },
  { name: 'Fenwick Trees', category: 'Advanced Structures' },
  { name: 'Number Theory', category: 'Math & Bits' },
  { name: 'Combinatorics', category: 'Math & Bits' },
  { name: 'Mathematics', category: 'Math & Bits' },
  { name: 'Computational Geometry', category: 'Math & Bits' },
];

export const STATUS_META: Record<ProblemStatus, { label: string; color: string; bg: string }> = {
  todo: { label: 'Todo', color: '#94A3B8', bg: 'rgba(148,163,184,0.12)' },
  attempted: { label: 'Attempted', color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
  solved: { label: 'Solved', color: '#10B981', bg: 'rgba(16,185,129,0.14)' },
  revisit: { label: 'Revisit', color: '#22D3EE', bg: 'rgba(34,211,238,0.14)' },
  abandoned: { label: 'Abandoned', color: '#F43F5E', bg: 'rgba(244,63,94,0.14)' },
};

export const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string }> = {
  low: { label: 'Low', color: '#64748B', bg: 'rgba(100,116,139,0.14)' },
  medium: { label: 'Medium', color: '#3B82F6', bg: 'rgba(59,130,246,0.14)' },
  high: { label: 'High', color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
  critical: { label: 'Critical', color: '#F43F5E', bg: 'rgba(244,63,94,0.16)' },
};

export const PLATFORM_META: Record<Platform, { label: string; short: string; color: string }> = {
  leetcode: { label: 'LeetCode', short: 'LC', color: '#F59E0B' },
  codeforces: { label: 'Codeforces', short: 'CF', color: '#38BDF8' },
  other: { label: 'Other', short: 'CP', color: '#94A3B8' },
};

export const ACCENT_OPTIONS = [
  { id: 'violet' as const, label: 'Electric Violet', hex: '#8B5CF6' },
  { id: 'cyan' as const, label: 'Soft Cyan', hex: '#06B6D4' },
  { id: 'indigo' as const, label: 'Indigo', hex: '#6366F1' },
  { id: 'emerald' as const, label: 'Emerald', hex: '#10B981' },
  { id: 'rose' as const, label: 'Rose', hex: '#F43F5E' },
];
