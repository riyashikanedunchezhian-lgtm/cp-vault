# CP Vault

**Master Problems. Track Progress. Think Better.**

CP Vault is a local-first, privacy-first Chrome Extension (Manifest V3) competitive programming workspace for **LeetCode** and **Codeforces**. It combines problem management, structured knowledge capture, spaced repetition, study planning, contest tracking, virtual contest simulation, focus timers, and real-data analytics — with no mandatory accounts, no tracking, and no paid API dependencies.

## Features

* **Platform Integration (LeetCode & Codeforces):** Unobtrusive Shadow-DOM floating bookmark pill (`Save to Vault`, quick intuition note, and dashboard launcher) with resilient DOM metadata extraction and automatic SPA navigation handling.

* **Smart Problem Management:** Deterministic problem IDs, URL normalization, duplicate detection, custom & nested collections, tags, priority/status tracking, bulk actions, table & grid views, sorting, advanced filtering, and random unsolved picker.

* **Problem Knowledge Workspace:** Autosaved structured notes (intuition, brute-force, optimized approach, algorithm, data structures, complexity, observations, edge cases, mistakes, lessons learned, personal hints, Markdown notes), multiple code solution records with syntax highlighting for **C++, Python, Java, and JavaScript**, GitHub URLs, prerequisite/related problem links, and Markdown export.

* **Topic Mastery Tracker:** 31 built-in algorithmic topics + custom topics with transparent scoring (`40 pts` solve volume requiring 10+ problems, `20 pts` completion ratio, `25 pts` confidence, `15 pts` revision retention) and manual overrides.

* **Spaced Repetition Engine:** Timezone-safe local date scheduling (`1, 3, 7, 14, 30` day default intervals, customizable), recall ratings (*Forgot Completely*, *Needed Hints*, *With Difficulty*, *Remembered Easily*), overdue/today/upcoming buckets, 3-week calendar, streak, and topic-wise recall performance.

* **Study Planner:** Daily/weekly/monthly goals, 7-day drag-and-drop task board, missed-task rescheduling, custom study plans, and daily notes.

* **Contest Arena & Virtual Contest Mode:** Optional read-only upcoming Codeforces contest discovery via the official public API, manual rating/rank logging, post-contest analysis, and timed virtual contests built from saved problems.

* **Practice & Weak Topic Mode:** Custom practice sets and transparent weak-topic recommendations prioritized by overdue revisions and low mastery scores.

* **Focus Mode:** Pomodoro timer and stopwatch linked directly to problems and topics with session history.

* **Analytics Center:** Real-data Recharts visualizations (no fake statistics) with `7D`, `30D`, `90D`, `6M`, `All Time`, and `Custom` date filters.

* **Command Palette & Shortcuts:** Keyboard-first `Ctrl+K` / `Cmd+K` universal search and command launcher, `Ctrl+Shift+A` quick add, and global `Ctrl+Shift+V` dashboard toggle.

* **Data Management & Privacy:** 100% local IndexedDB (Dexie) + Chrome Storage API settings, JSON export/import with schema validation and duplicate skipping, CSV export, optional WebCrypto **AES-GCM-256** encrypted backups, database integrity check, and storage usage reporting.

## Architecture

```
CP-Vault/
├── manifest.json              # Chrome Extension Manifest V3
├── public/icons/              # Extension PNG icons (16, 32, 48, 128)
├── scripts/
│   └── build-extension.mjs    # Bundles background worker & content scripts + copies assets
├── src/
│   ├── background/            # MV3 service worker (shared extension-origin IndexedDB access)
│   ├── content/
│   │   ├── leetcode/          # LeetCode metadata extractor & entry point
│   │   ├── codeforces/        # Codeforces metadata extractor & entry point
│   │   └── shared/            # Shadow-DOM isolated floating widget
│   ├── database/              # Dexie schema, default seeds, integrity check
│   ├── storage/               # Settings (chrome.storage.local) & backup/encryption module
│   ├── services/              # Problem, collection, note, solution & filter services
│   ├── revision/              # Timezone-safe spaced repetition engine
│   ├── analytics/             # Real-data aggregation & transparent mastery scoring
│   ├── integrations/          # Public Codeforces contest API & Markdown exporter
│   ├── components/            # Layout, badges, modals, CommandPalette, EmptyState
│   ├── pages/                 # All workspace pages (Overview, Problems, Detail, etc.)
│   ├── popup/                 # Compact quick-action popup app
│   ├── dashboard/             # Full-page workspace dashboard app
│   ├── styles/                # Tailwind CSS + Dark/Light/Accent/Density design tokens
│   ├── types/                 # TypeScript interfaces
│   └── utils/                 # Deterministic IDs, date math, syntax highlighting, constants
└── tests/                     # Vitest unit tests (jsdom + fake-indexeddb)

```

## Prerequisites

* **Node.js** 18+ and **npm** 9+

* **Google Chrome** or any Chromium-based browser (Edge, Brave, Arc)

## Development Setup

```
cd CP-Vault
npm install
npm run typecheck
npm test
npm run build

```

Available scripts:

* `npm run dev` — Start Vite dev server for rapid UI iteration.

* `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`).

* `npm test` — Execute the Vitest unit test suite (`fake-indexeddb` + `jsdom`).

* `npm run build` — Build popup, dashboard, background service worker, content scripts, manifest, and icons into `dist/`.

## Installing in Chrome (Unpacked Extension)

1. Either extract **`CP-Vault-Build.zip`** or run `npm run build` to generate the `dist/` folder.

2. Open Chrome and navigate to `chrome://extensions`.

3. Enable **Developer mode** (top-right toggle).

4. Click **Load unpacked**.

5. Select the extracted `CP-Vault-Build` folder (or `CP-Vault/dist`).

6. Pin **CP Vault** to your toolbar and click it to open the quick-action panel or launch the full dashboard.

## Data Backup & Privacy

* All problems, notes, solutions, revisions, plans, focus sessions, and contests are stored locally in your browser's **IndexedDB** (`CPVaultDB`).

* Lightweight preferences (theme, accent, density, goals, intervals) use `chrome.storage.local`.

* Go to **Data & Backups** in the dashboard sidebar to:

  * Export/import a full **JSON backup** (with strict validation and duplicate skipping on merge).

  * Export problems as **CSV**.

  * Export/import a passphrase-protected **AES-GCM-256 encrypted JSON backup** (PBKDF2 SHA-256, 100,000 iterations).

  * Run a **Database Integrity Check** to detect orphan records or duplicate URLs.

## Troubleshooting

* **Floating widget doesn't appear on LeetCode/Codeforces:** Refresh the tab after installing or updating the extension. Ensure you are on a problem page (`/problems/...` on LeetCode or `/problemset/problem/...`, `/contest/.../problem/...`, `/gym/.../problem/...` on Codeforces).

* **Upcoming Codeforces contests fail to load:** The public `codeforces.com/api/contest.list` endpoint may be temporarily rate-limited or offline. Use **Log Contest** to add entries manually.

* **No data in Analytics charts:** CP Vault never generates fake analytics. Add problems, mark them solved, log focus sessions, or complete revisions to populate charts.

## Limitations

* Does **not** automatically submit solutions to LeetCode or Codeforces.

* Does **not** access authenticated user accounts, private submissions, or bypass CAPTCHAs/rate limits.

* Platform DOM redesigns may temporarily affect automatic difficulty/tag extraction; manual editing and URL fallback entry are always available.

## Firefox Compatibility Status

The extension is built with standard **WebExtensions Manifest V3** APIs, TypeScript, and React with isolated content scripts and zero Chrome-only UI dependencies. Running on Firefox requires a minor manifest adaptation (`background.scripts` instead of `background.service_worker` and `browser_specific_settings.gecko.id`). This is planned as a future target.

## License

MIT — see `LICENSE`.