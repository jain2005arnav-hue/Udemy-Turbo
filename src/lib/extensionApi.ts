import type {
  ExtensionCommand,
  StorageState,
  TabMessage,
  TabResponse,
  Theme,
} from '../types.ts';
import {
  DEFAULT_PRESETS,
  LEGACY_CAPTIONS_KEY,
  LEGACY_PRESETS_KEY,
} from './constants.ts';
import {
  isUdemyUrl,
  normalizeCaptions,
  normalizePresets,
  normalizeSpeed,
  normalizeTab,
  normalizeTheme,
  normalizeVideoFilter,
  safeJsonParse,
} from './utils.ts';

const getApi = () =>
  (globalThis as typeof globalThis & { browser?: typeof chrome }).browser ?? globalThis.chrome;

export async function storageGet<K extends keyof StorageState>(
  keys: K[],
): Promise<Partial<Pick<StorageState, K>>> {
  try {
    const api = getApi();
    return (await api.storage.local.get(keys)) as Partial<Pick<StorageState, K>>;
  } catch {
    return {};
  }
}

export async function storageSet(items: Partial<StorageState>): Promise<void> {
  try {
    const api = getApi();
    await api.storage.local.set(items);
  } catch {
    // Ignore storage write errors cleanly
  }
}

let migrationPromise: Promise<StorageState> | null = null;

export function loadAndMigrateStorage(): Promise<StorageState> {
  if (!migrationPromise) {
    migrationPromise = runLoadAndMigrateStorage().finally(() => {
      migrationPromise = null;
    });
  }
  return migrationPromise;
}

async function runLoadAndMigrateStorage(): Promise<StorageState> {
  const keys: (keyof StorageState)[] = [
    'migratedV3',
    'presets',
    'speed',
    'theme',
    'activeTab',
    'captionsEnabled',
    'captions',
    'videoFilter',
  ];
  const stored = await storageGet(keys);

  // One-time safe migration from legacy v3 localStorage keys (runs even if background.js seeded defaults)
  if (!stored.migratedV3) {
    const toPersist: Partial<StorageState> = { migratedV3: true };

    try {
      const legacyPresetsRaw = localStorage.getItem(LEGACY_PRESETS_KEY);
      if (legacyPresetsRaw !== null) {
        const parsed = safeJsonParse<unknown>(legacyPresetsRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          stored.presets = normalizePresets(parsed);
          toPersist.presets = stored.presets;
        }
        localStorage.removeItem(LEGACY_PRESETS_KEY);
      }
    } catch {
      // Ignore localStorage access errors
    }

    try {
      const legacyCaptionsRaw = localStorage.getItem(LEGACY_CAPTIONS_KEY);
      if (legacyCaptionsRaw !== null) {
        const parsed = safeJsonParse<unknown>(legacyCaptionsRaw);
        if (parsed && typeof parsed === 'object') {
          stored.captions = normalizeCaptions(parsed);
          toPersist.captions = stored.captions;
        }
        localStorage.removeItem(LEGACY_CAPTIONS_KEY);
      }
    } catch {
      // Ignore localStorage access errors
    }

    await storageSet(toPersist);
  }

  return {
    migratedV3: true,
    presets: Array.isArray(stored.presets) ? normalizePresets(stored.presets) : [...DEFAULT_PRESETS],
    speed: normalizeSpeed(stored.speed),
    theme: normalizeTheme(stored.theme),
    activeTab: normalizeTab(stored.activeTab),
    captionsEnabled: typeof stored.captionsEnabled === 'boolean' ? stored.captionsEnabled : true,
    captions: normalizeCaptions(stored.captions),
    videoFilter: normalizeVideoFilter(stored.videoFilter),
  };
}

export async function sendToUdemyTab(
  msg: TabMessage,
): Promise<
  | { ok: true; onUdemy: true; data: TabResponse }
  | { ok: false; onUdemy: boolean; error: string }
> {
  const api = getApi();
  let tab: chrome.tabs.Tab | null = null;

  try {
    const tabs = await api.tabs.query({ active: true, currentWindow: true });
    tab = Array.isArray(tabs) ? (tabs[0] ?? null) : null;
  } catch {
    return { ok: false, onUdemy: false, error: 'Switch to an active Udemy tab first.' };
  }

  if (!tab || typeof tab.id !== 'number' || tab.id < 0 || !isUdemyUrl(tab.url)) {
    return { ok: false, onUdemy: false, error: 'Switch to an active Udemy tab first.' };
  }

  try {
    const res = (await api.tabs.sendMessage(tab.id, msg)) as TabResponse | undefined;
    if (!res || typeof res !== 'object') {
      return {
        ok: false,
        onUdemy: true,
        error: 'Could not connect to this Udemy tab. Try refreshing the page.',
      };
    }
    return { ok: true, onUdemy: true, data: res };
  } catch {
    // Fallback: content.js may not be injected into pre-existing tabs yet
    try {
      await api.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });
      const res = (await api.tabs.sendMessage(tab.id, msg)) as TabResponse | undefined;
      if (!res || typeof res !== 'object') {
        return {
          ok: false,
          onUdemy: true,
          error: 'Could not connect to this Udemy tab. Try refreshing the page.',
        };
      }
      return { ok: true, onUdemy: true, data: res };
    } catch {
      return {
        ok: false,
        onUdemy: true,
        error: 'Could not connect to this Udemy tab. Try refreshing the page.',
      };
    }
  }
}

export async function getCommands(): Promise<ExtensionCommand[] | null> {
  try {
    const api = getApi();
    const commands = await api?.commands?.getAll?.();
    return Array.isArray(commands) ? commands : null;
  } catch {
    return null;
  }
}

export function syncColorSchemeMeta(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="color-scheme"]');
  meta?.setAttribute('content', theme === 'light' ? 'light' : 'dark');
}
