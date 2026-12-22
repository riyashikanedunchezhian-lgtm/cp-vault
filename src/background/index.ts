import type { ExtractedProblemMetadata } from '@/types';
import { ensureDefaultSeeds } from '@/database/db';
import {
  addProblem,
  deleteProblem,
  findDuplicateProblem,
  getOrCreateNote,
  saveNote,
  updateProblem,
} from '@/services/problems';

chrome.runtime.onInstalled.addListener(async () => {
  await ensureDefaultSeeds();
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-dashboard') {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
  }
});

interface RuntimeMessage {
  type: 'CHECK_BOOKMARK' | 'TOGGLE_BOOKMARK' | 'SAVE_QUICK_NOTE' | 'OPEN_DASHBOARD';
  payload?: ExtractedProblemMetadata | { metadata: ExtractedProblemMetadata; note: string };
}

chrome.runtime.onMessage.addListener((msg: RuntimeMessage, _sender, sendResponse) => {
  (async () => {
    await ensureDefaultSeeds();

    if (msg.type === 'OPEN_DASHBOARD') {
      await chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === 'CHECK_BOOKMARK' && msg.payload && 'url' in msg.payload) {
      const existing = await findDuplicateProblem(
        msg.payload.url,
        msg.payload.platform,
        msg.payload.platformProblemId
      );
      if (existing) {
        await updateProblem(existing.id, { lastVisitedAt: new Date().toISOString() });
      }
      sendResponse({ ok: true, bookmarked: Boolean(existing), problem: existing });
      return;
    }

    if (msg.type === 'TOGGLE_BOOKMARK' && msg.payload && 'url' in msg.payload) {
      const meta = msg.payload;
      const existing = await findDuplicateProblem(meta.url, meta.platform, meta.platformProblemId);
      if (existing) {
        await deleteProblem(existing.id);
        sendResponse({ ok: true, bookmarked: false });
      } else {
        const res = await addProblem({
          platform: meta.platform,
          platformProblemId: meta.platformProblemId,
          title: meta.title,
          url: meta.url,
          difficulty: meta.difficulty,
          rating: meta.rating,
          tags: meta.tags,
          contestName: meta.contestName,
          contestId: meta.contestId,
        });
        sendResponse({ ok: true, bookmarked: true, problem: res.problem });
      }
      return;
    }

    if (msg.type === 'SAVE_QUICK_NOTE' && msg.payload && 'metadata' in msg.payload) {
      const { metadata, note } = msg.payload;
      const { problem } = await addProblem({
        platform: metadata.platform,
        platformProblemId: metadata.platformProblemId,
        title: metadata.title,
        url: metadata.url,
        difficulty: metadata.difficulty,
        rating: metadata.rating,
        tags: metadata.tags,
        contestName: metadata.contestName,
        contestId: metadata.contestId,
      });
      const existingNote = await getOrCreateNote(problem.id);
      const nextIntuition = existingNote.intuition
        ? `${existingNote.intuition}\n\n${note}`
        : note;
      await saveNote({ ...existingNote, intuition: nextIntuition });
      sendResponse({ ok: true, problemId: problem.id });
      return;
    }

    sendResponse({ ok: false });
  })().catch((err) => {
    console.error('[CP Vault background]', err);
    sendResponse({ ok: false, error: String(err) });
  });

  return true; // keep message channel open for async response
});
