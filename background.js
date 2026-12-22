const api = globalThis.browser ?? globalThis.chrome;

const DEFAULTS = {
  speed: null,
  theme: 'dark',
  activeTab: 'speed',
  captionsEnabled: true,
  videoFilter: {
    brightness: 100,
    contrast: 100,
    saturate: 100,
    sepia: 0,
    invert: false,
    grayscale: false,
  },
};

const BADGE_COLOR = '#6d28d9';

function isUdemyUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const h = parsed.hostname.toLowerCase();
    return h === 'udemy.com' || h.endsWith('.udemy.com');
  } catch {
    return false;
  }
}

async function setBadge(tabId, speed) {
  if (typeof tabId !== 'number') return;
  try {
    await api.action.setBadgeBackgroundColor({ tabId, color: BADGE_COLOR });
    try {
      await api.action.setBadgeTextColor?.({ tabId, color: '#ffffff' });
    } catch {
      // Unsupported on older Chromium (< 110) or older Firefox builds
    }
    const text = speed == null || speed === 1 ? '' : String(speed);
    await api.action.setBadgeText({ tabId, text });
  } catch {
    // Tab may have closed before badge update completed
  }
}

async function sendToTab(tabId, msg) {
  try {
    return await api.tabs.sendMessage(tabId, msg);
  } catch {
    try {
      await api.scripting.executeScript({
        target: { tabId },
        files: ['content.js'],
      });
      return await api.tabs.sendMessage(tabId, msg);
    } catch {
      return null;
    }
  }
}

async function syncUdemyTabBadges(speed) {
  try {
    const tabs = await api.tabs.query({ url: '*://*.udemy.com/*' });
    await Promise.all(
      tabs
        .filter((tab) => typeof tab.id === 'number' && isUdemyUrl(tab.url))
        .map((tab) => setBadge(tab.id, speed))
    );
  } catch {
    // Ignore tab query errors
  }
}

api.runtime.onInstalled.addListener(async () => {
  try {
    const keys = Object.keys(DEFAULTS);
    const existing = await api.storage.local.get(keys);
    const missing = {};

    for (const key of keys) {
      if (existing[key] === undefined) {
        const value = DEFAULTS[key];
        missing[key] = typeof value === 'object' && value !== null ? { ...value } : value;
      }
    }

    if (Object.keys(missing).length > 0) {
      await api.storage.local.set(missing);
    }
  } catch {
    // Storage unavailable during install edge case
  }
});

api.commands?.onCommand?.addListener(async (command) => {
  let msg = null;
  if (command === 'speed-down') {
    msg = { type: 'STEP_SPEED', delta: -0.25 };
  } else if (command === 'speed-up') {
    msg = { type: 'STEP_SPEED', delta: 0.25 };
  } else if (command === 'speed-reset') {
    msg = { type: 'STEP_SPEED', delta: 0 };
  } else if (command === 'toggle-pip') {
    msg = { type: 'TOGGLE_PIP' };
  } else if (command === 'toggle-video-contrast') {
    msg = { type: 'TOGGLE_CONTRAST_FILTER' };
  }

  if (!msg) return;

  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (!tab || typeof tab.id !== 'number' || !isUdemyUrl(tab.url)) return;

    const response = await sendToTab(tab.id, msg);
    if (
      msg.type === 'STEP_SPEED' &&
      response &&
      Object.prototype.hasOwnProperty.call(response, 'speed')
    ) {
      await setBadge(tab.id, response.speed);
    }
  } catch {
    // Ignore tabs where scripting or messaging is unavailable
  }
});

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'UPDATE_BADGE') return false;

  (async () => {
    try {
      const speed = message.speed ?? null;
      let tabId = sender?.tab?.id;

      if (typeof tabId !== 'number') {
        const [tab] = await api.tabs.query({ active: true, currentWindow: true });
        if (tab && typeof tab.id === 'number' && isUdemyUrl(tab.url)) {
          tabId = tab.id;
        }
      }

      if (typeof tabId === 'number') {
        await setBadge(tabId, speed);
      }

      sendResponse({ ok: true });
    } catch {
      sendResponse({ ok: false });
    }
  })();

  return true;
});

api.tabs?.onActivated?.addListener(async ({ tabId }) => {
  try {
    const tab = await api.tabs.get(tabId);
    if (!tab || !isUdemyUrl(tab.url)) {
      await setBadge(tabId, null);
      return;
    }

    const { speed } = await api.storage.local.get(['speed']);
    await setBadge(tabId, speed ?? null);
  } catch {
    // Tab may no longer exist
  }
});

api.tabs?.onUpdated?.addListener(async (tabId, changeInfo, tab) => {
  if (!changeInfo.url && changeInfo.status !== 'complete') return;

  try {
    if (!tab || !isUdemyUrl(tab.url)) {
      await setBadge(tabId, null);
      return;
    }

    const { speed } = await api.storage.local.get(['speed']);
    await setBadge(tabId, speed ?? null);
  } catch {
    // Tab may have closed during navigation
  }
});

api.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local' || !Object.prototype.hasOwnProperty.call(changes, 'speed')) {
    return;
  }

  const nextSpeed = changes.speed.newValue ?? null;
  await syncUdemyTabBadges(nextSpeed);
});
