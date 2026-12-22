import type { ExtractedProblemMetadata } from '@/types';

const WIDGET_ID = 'cp-vault-shadow-host';

/**
 * Mounts an unobtrusive, Shadow-DOM-isolated floating bookmark pill on supported problem pages.
 * Never alters host page CSS or blocks problem statements.
 */
export function mountVaultWidget(getMetadata: () => ExtractedProblemMetadata | null): void {
  if (document.getElementById(WIDGET_ID)) return;

  const host = document.createElement('div');
  host.id = WIDGET_ID;
  host.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483640;font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;';
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      .wrap { display:flex; align-items:center; gap:6px; background:#10131A; border:1px solid #262B36; border-radius:9999px; padding:5px 6px 5px 10px; box-shadow:0 8px 28px rgba(0,0,0,0.45); color:#F1F5F9; font-size:12px; transition:all 150ms ease; }
      .wrap:hover { border-color:#8B5CF6; }
      .dot { width:8px; height:8px; border-radius:9999px; background:#8B5CF6; flex-shrink:0; }
      .dot.saved { background:#10B981; }
      button { border:none; background:transparent; color:#F1F5F9; font-size:12px; font-weight:500; cursor:pointer; padding:4px 8px; border-radius:9999px; transition:background 150ms ease; font-family:inherit; }
      button:hover { background:#1A1F2C; }
      button.primary { background:#8B5CF6; color:#fff; }
      button.primary:hover { background:#7C3AED; }
      button.saved { background:rgba(16,185,129,0.16); color:#34D399; }
      .drawer { position:absolute; bottom:44px; right:0; width:268px; background:#151923; border:1px solid #262B36; border-radius:12px; padding:12px; box-shadow:0 16px 40px rgba(0,0,0,0.55); display:none; flex-direction:column; gap:8px; }
      .drawer.open { display:flex; }
      .title { font-size:12px; font-weight:600; color:#F1F5F9; }
      textarea { width:100%; box-sizing:border-box; min-height:76px; background:#0B0D12; border:1px solid #262B36; border-radius:8px; color:#F1F5F9; font-size:12px; padding:8px; resize:vertical; font-family:inherit; }
      textarea:focus { outline:none; border-color:#8B5CF6; }
      .row { display:flex; justify-content:space-between; align-items:center; gap:6px; }
      .status { font-size:11px; color:#94A3B8; }
    </style>
    <div class="drawer" id="drawer">
      <div class="title">Quick Intuition Note</div>
      <textarea id="note-input" placeholder="Key observation, pattern, or edge case..."></textarea>
      <div class="row">
        <span class="status" id="note-status">Saves to CP Vault</span>
        <button class="primary" id="save-note-btn">Save</button>
      </div>
    </div>
    <div class="wrap">
      <span class="dot" id="dot"></span>
      <button id="toggle-btn" class="primary">Save to Vault</button>
      <button id="note-btn" title="Quick Note">Note</button>
      <button id="open-btn" title="Open Dashboard">↗</button>
    </div>
  `;

  const dot = shadow.getElementById('dot')!;
  const toggleBtn = shadow.getElementById('toggle-btn')!;
  const noteBtn = shadow.getElementById('note-btn')!;
  const openBtn = shadow.getElementById('open-btn')!;
  const drawer = shadow.getElementById('drawer')!;
  const noteInput = shadow.getElementById('note-input') as HTMLTextAreaElement;
  const noteStatus = shadow.getElementById('note-status')!;
  const saveNoteBtn = shadow.getElementById('save-note-btn')!;

  let isSaved = false;

  const updateUi = (saved: boolean) => {
    isSaved = saved;
    if (saved) {
      dot.classList.add('saved');
      toggleBtn.textContent = 'Bookmarked ✓';
      toggleBtn.className = 'saved';
    } else {
      dot.classList.remove('saved');
      toggleBtn.textContent = 'Save to Vault';
      toggleBtn.className = 'primary';
    }
  };

  const syncStatus = () => {
    const meta = getMetadata();
    if (!meta || !chrome?.runtime?.sendMessage) return;
    chrome.runtime.sendMessage({ type: 'CHECK_BOOKMARK', payload: meta }, (res) => {
      if (chrome.runtime.lastError) return;
      if (res && typeof res.bookmarked === 'boolean') updateUi(res.bookmarked);
    });
  };

  toggleBtn.addEventListener('click', () => {
    const meta = getMetadata();
    if (!meta) return;
    chrome.runtime.sendMessage({ type: 'TOGGLE_BOOKMARK', payload: meta }, (res) => {
      if (chrome.runtime.lastError) return;
      if (res && typeof res.bookmarked === 'boolean') updateUi(res.bookmarked);
    });
  });

  noteBtn.addEventListener('click', () => {
    drawer.classList.toggle('open');
  });

  saveNoteBtn.addEventListener('click', () => {
    const meta = getMetadata();
    const text = noteInput.value.trim();
    if (!meta || !text) return;
    noteStatus.textContent = 'Saving...';
    chrome.runtime.sendMessage({ type: 'SAVE_QUICK_NOTE', payload: { metadata: meta, note: text } }, (res) => {
      if (chrome.runtime.lastError || !res?.ok) {
        noteStatus.textContent = 'Could not save';
        return;
      }
      updateUi(true);
      noteStatus.textContent = 'Saved ✓';
      setTimeout(() => {
        noteStatus.textContent = 'Saves to CP Vault';
        drawer.classList.remove('open');
        noteInput.value = '';
      }, 800);
    });
  });

  openBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
  });

  syncStatus();

  // Handle SPA navigation (especially LeetCode)
  let lastHref = location.href;
  const observer = new MutationObserver(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      setTimeout(syncStatus, 800);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Also respond to metadata extraction requests from the popup
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'EXTRACT_METADATA') {
      sendResponse({ metadata: getMetadata() });
    }
    return false;
  });
}
