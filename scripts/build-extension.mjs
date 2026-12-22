import { build } from 'esbuild';
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync } from 'fs';
import { resolve } from 'path';

const root = resolve(process.cwd());
const dist = resolve(root, 'dist');
const distChrome = resolve(root, 'dist-chrome');
const distFirefox = resolve(root, 'dist-firefox');

async function buildExtensionScripts() {
  mkdirSync(dist, { recursive: true });

  // Background service worker / module script
  await build({
    entryPoints: [resolve(root, 'src/background/index.ts')],
    outfile: resolve(dist, 'background.js'),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['chrome114', 'firefox109'],
    minify: true,
    sourcemap: false,
  });

  // LeetCode content script (IIFE for MV3 content scripts)
  await build({
    entryPoints: [resolve(root, 'src/content/leetcode/index.ts')],
    outfile: resolve(dist, 'content-leetcode.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome114', 'firefox109'],
    minify: true,
    sourcemap: false,
  });

  // Codeforces content script (IIFE for MV3 content scripts)
  await build({
    entryPoints: [resolve(root, 'src/content/codeforces/index.ts')],
    outfile: resolve(dist, 'content-codeforces.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome114', 'firefox109'],
    minify: true,
    sourcemap: false,
  });

  // Copy Chrome manifest & icons into dist/
  copyFileSync(resolve(root, 'manifest.json'), resolve(dist, 'manifest.json'));
  const iconsSrc = resolve(root, 'public/icons');
  const iconsDst = resolve(dist, 'icons');
  if (existsSync(iconsSrc)) {
    cpSync(iconsSrc, iconsDst, { recursive: true });
  }

  // Create clean Chrome distribution folder
  rmSync(distChrome, { recursive: true, force: true });
  cpSync(dist, distChrome, { recursive: true });

  // Create clean Firefox distribution folder with manifest.firefox.json
  rmSync(distFirefox, { recursive: true, force: true });
  cpSync(dist, distFirefox, { recursive: true });
  copyFileSync(resolve(root, 'manifest.firefox.json'), resolve(distFirefox, 'manifest.json'));

  console.log('✓ Built Chrome (dist-chrome/) and Firefox (dist-firefox/) extension distributions.');
}

buildExtensionScripts().catch((err) => {
  console.error(err);
  process.exit(1);
});
