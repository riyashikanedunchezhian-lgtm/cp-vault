# Free GitHub Hosting & Deployment Guide

This guide shows how to host the **CP Vault** landing page and distribute Chrome & Firefox releases for **\$0** using **GitHub Repositories, GitHub Pages, and GitHub Releases**.

## 1. Create a GitHub Repository

1. Sign in to GitHub and create a new **public** repository (for example, `cp-vault`).
2. Push this project to the `main` branch:

```bash
cd CP-Vault
git init
git add .
git commit -m "Initial release: CP Vault v1.0.0"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

## 2. Configure Landing Page Links (No Hardcoded URLs)

Before deploying the landing page, open `docs/config.js` and fill in your actual GitHub username and repository name:

```js
window.CP_VAULT_CONFIG = {
  repoOwner: "YOUR_USERNAME",
  repoName: "YOUR_REPO",
  version: "1.0.0",
};
```

Until those values are updated, the landing page gracefully hides unconfigured release URLs and displays instructions instead of broken links.

## 3. Enable GitHub Pages (Free Static Hosting)

1. Go to your repository on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Commit and push any change in `docs/` (or run the **Deploy GitHub Pages** workflow manually under the **Actions** tab).
4. Your landing page will be live at:
   `https://<YOUR_USERNAME>.github.io/<YOUR_REPO>/`

## 4. Publish Chrome & Firefox Releases Automatically

Every time you push a version tag starting with `v`, GitHub Actions automatically:
1. Runs `npm ci`, `npm run typecheck`, and `npm test`.
2. Builds both **Chrome** (`dist-chrome/`) and **Firefox** (`dist-firefox/`).
3. Packages `cp-vault-chrome-vX.Y.Z.zip` and `cp-vault-firefox-vX.Y.Z.zip`.
4. Publishes a **GitHub Release** with both ZIP files attached and auto-generated release notes.

To publish `v1.0.0`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## 5. Browser-Specific Installation Instructions

### Chrome / Edge / Brave / Arc (Unpacked)
1. Download `cp-vault-chrome-v1.0.0.zip` from GitHub Releases and extract it.
2. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted folder containing `manifest.json`.

### Firefox (Temporary Add-on / Developer)
1. Download `cp-vault-firefox-v1.0.0.zip` from GitHub Releases and extract it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...**.
4. Select `manifest.json` inside the extracted folder.
*(For permanent unsigned installs, use Firefox Developer Edition/Nightly or submit the packaged ZIP to addons.mozilla.org for free signing.)*
