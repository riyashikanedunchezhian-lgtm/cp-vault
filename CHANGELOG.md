# Changelog

All notable changes to **CP Vault** are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and uses Semantic Versioning.

## [1.0.0] — 2026-12-22

### Added
- **Chrome & Firefox Manifest V3 builds** (`dist-chrome/` and `dist-firefox/`).
- **Platform content scripts** with Shadow-DOM floating bookmark pill and quick-note drawer for LeetCode and Codeforces.
- **Smart Problem Manager** with deterministic IDs, URL normalization, duplicate detection, custom/nested collections, tags, bulk actions, table/grid views, sorting, filtering, and random unsolved picker.
- **Problem Knowledge Workspace** with autosaved structured notes (intuition, brute-force, optimized approach, algorithm, data structures, complexity, observations, edge cases, mistakes, lessons learned, personal hints, Markdown notes) and syntax-highlighted solutions for C++, Python, Java, and JavaScript.
- **Spaced Repetition Engine** with timezone-safe local date keys (`1, 3, 7, 14, 30` day default intervals), 4-tier recall rating, 3-week revision calendar, streak, and topic-wise recall performance.
- **Topic Mastery Tracker** with 31 built-in topics, custom topics, transparent weighted scoring, and manual overrides.
- **Study Planner** with daily/weekly/monthly goals, 7-day drag-and-drop task board, missed-task rescheduling, custom plans, and daily notes.
- **Contest Arena & Virtual Contest Mode** with optional public Codeforces API discovery, manual rating history, post-contest analysis, and timed virtual contests.
- **Practice & Weak Topic Mode** with transparent selection explanations.
- **Focus Mode** with Pomodoro timer, stopwatch, and problem-linked session logging.
- **Analytics Center** powered by Recharts using real locally stored data and configurable date filters.
- **Command Palette (`Ctrl/Cmd+K`)** and keyboard shortcuts.
- **Data Management** with JSON export/import validation, duplicate skipping on merge, CSV export, optional WebCrypto AES-GCM-256 encrypted backups, database integrity check, and storage usage reporting.
- **GitHub-ready free distribution**: GitHub Pages landing page (`docs/`), GitHub Actions CI/Release & Pages workflows, Privacy Policy, and Deployment Guide.
