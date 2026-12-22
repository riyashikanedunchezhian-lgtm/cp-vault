# Privacy Policy — CP Vault

**Effective Date:** December 22, 2026

CP Vault is designed as a **100% local-first, privacy-first** browser extension.

## Data Collection
- **We do not collect, transmit, sell, or share any personal data.**
- CP Vault has **no mandatory account**, **no backend server**, **no external analytics**, **no telemetry**, and **no advertisements**.

## Local Storage
All workspace data—including bookmarked problems, notes, solution code snippets, collections, revision schedules, study plans, focus sessions, and contest logs—is stored strictly inside your browser's local **IndexedDB** (`CPVaultDB`). Lightweight UI preferences (theme, accent color, density, goals, intervals) are stored locally in `chrome.storage.local` (or `browser.storage.local` on Firefox).

## Optional Network Requests
The only external network request CP Vault ever initiates is an optional, user-triggered, read-only request to the official public Codeforces contest endpoint (`https://codeforces.com/api/contest.list?gym=false`) when you click **Discover CF Contests** in the Contest Arena. No user credentials, cookies, or personal data are sent.

## Backups & Encryption
Exported JSON, CSV, and Markdown files are generated locally in your browser and saved directly to your device. When you choose encrypted backup export, data is encrypted locally using WebCrypto **AES-GCM-256** with a passphrase that never leaves your browser.

## Permissions Rationale
- `storage` — Persist local UI settings and preferences.
- `activeTab` & `scripting` — Detect the active LeetCode or Codeforces problem page when you open the extension popup.
- Host permissions (`leetcode.com`, `codeforces.com`) — Run unobtrusive, Shadow-DOM bookmark widgets only on supported problem pages.
