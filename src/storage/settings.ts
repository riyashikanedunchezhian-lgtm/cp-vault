import type { UserSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';

const SETTINGS_KEY = 'cp_vault_settings';

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

export async function loadSettings(): Promise<UserSettings> {
  try {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(SETTINGS_KEY);
      const saved = result?.[SETTINGS_KEY] as Partial<UserSettings> | undefined;
      return saved ? { ...DEFAULT_SETTINGS, ...saved, shortcuts: { ...DEFAULT_SETTINGS.shortcuts, ...(saved.shortcuts || {}) } } : { ...DEFAULT_SETTINGS };
    }
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const saved = JSON.parse(raw) as Partial<UserSettings>;
    return { ...DEFAULT_SETTINGS, ...saved, shortcuts: { ...DEFAULT_SETTINGS.shortcuts, ...(saved.shortcuts || {}) } };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  const current = await loadSettings();
  const next: UserSettings = {
    ...current,
    ...patch,
    shortcuts: {
      ...current.shortcuts,
      ...(patch.shortcuts || {}),
    },
  };
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  } else {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  }
  return next;
}

export function applyThemeAndDensity(settings: Pick<UserSettings, 'theme' | 'accent' | 'density'>): void {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const resolved = settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : settings.theme;
  root.classList.remove('dark', 'light');
  root.classList.add(resolved);
  root.setAttribute('data-accent', settings.accent);
  root.setAttribute('data-density', settings.density);
}
