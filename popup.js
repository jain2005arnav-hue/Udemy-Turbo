'use strict';

const api = globalThis.browser ?? globalThis.chrome;

/* ==========================================================================
   Defaults & Presets (Shared Storage Schema with background.js / content.js)
   ========================================================================== */

const LEGACY_PRESETS_KEY = 'udemy_turbo_presets_v3';
const LEGACY_CAPTIONS_KEY = 'udemy_turbo_captions_v1';

const DEFAULT_PRESETS = [1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 3.0];
const DEFAULT_CAPTIONS = {
  size: 22,
  offset: 0,
  color: '#ffffff',
  bg: 'solid',
  opacity: 92,
  font: 'sans',
  bold: false
};
const DEFAULT_VIDEO_FILTER = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  invert: false,
  grayscale: false
};

const VALID_THEMES = ['dark', 'light', 'hc'];
const VALID_TABS = ['speed', 'captions', 'video'];
const VALID_BGS = ['solid', 'pill', 'light', 'shadow', 'none'];
const VALID_FONTS = ['sans', 'readable', 'mono', 'serif'];

const THEME_LABELS = {
  dark: 'Dark',
  light: 'Light',
  hc: 'High Contrast'
};

const CAPTION_PRESETS = {
  solid: { color: '#ffffff', bg: 'solid', opacity: 92, bold: false },
  'yellow-hc': { color: '#fde047', bg: 'solid', opacity: 100, bold: true },
  'soft-pill': { color: '#ffffff', bg: 'pill', opacity: 62, bold: false },
  paper: { color: '#000000', bg: 'light', opacity: 92, bold: false }
};

const VIDEO_FILTER_PRESETS = {
  normal: { brightness: 100, contrast: 100, saturate: 100, sepia: 0, invert: false, grayscale: false },
  brighter: { brightness: 124, contrast: 106, saturate: 105, sepia: 0, invert: false, grayscale: false },
  hc: { brightness: 105, contrast: 135, saturate: 112, sepia: 0, invert: false, grayscale: false },
  warm: { brightness: 86, contrast: 104, saturate: 85, sepia: 42, invert: false, grayscale: false },
  'dark-slides': { brightness: 94, contrast: 108, saturate: 90, sepia: 0, invert: true, grayscale: false }
};

const FONT_STACKS = {
  sans: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
  readable: '"Atkinson Hyperlegible", Verdana, Tahoma, "Segoe UI", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  serif: 'Georgia, Cambria, "Times New Roman", serif'
};

/* ==========================================================================
   State
   ========================================================================== */

const state = {
  presets: [...DEFAULT_PRESETS],
  speed: null,          // desired default speed in storage (null => 1.0)
  liveSpeed: 1.0,       // actual video playbackRate when hasVideo === true
  hasVideo: false,
  onUdemy: false,
  pipActive: false,
  pipSupported: false,
  loop: { a: null, b: null },
  theme: 'dark',
  activeTab: 'speed',
  captionsEnabled: true,
  captions: { ...DEFAULT_CAPTIONS },
  videoFilter: { ...DEFAULT_VIDEO_FILTER }
};

let vfSaveTimer = null;
let capSaveTimer = null;
let statusHideTimer = null;

/* ==========================================================================
   DOM References
   ========================================================================== */

const rootEl = document.documentElement;
const themeCycleBtn = document.getElementById('themeCycleBtn');
const themeIconDark = document.getElementById('themeIconDark');
const themeIconLight = document.getElementById('themeIconLight');
const themeIconHc = document.getElementById('themeIconHc');
const currentSpeedEl = document.getElementById('currentSpeed');

const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
const tabPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

const presetsEl = document.getElementById('presets');
const addForm = document.getElementById('addForm');
const speedInput = document.getElementById('speedInput');
const loopStatusEl = document.getElementById('loopStatus');
const loopSetABtn = document.getElementById('loopSetA');
const loopSetBBtn = document.getElementById('loopSetB');
const loopClearBtn = document.getElementById('loopClear');

const capEnabledBtn = document.getElementById('capEnabledBtn');
const capPreviewEl = document.getElementById('capPreview');
const capPreviewStage = capPreviewEl.parentElement;
const capPreviewOffHint = document.getElementById('capPreviewOffHint');
const capSize = document.getElementById('capSize');
const capSizeVal = document.getElementById('capSizeVal');
const capOffset = document.getElementById('capOffset');
const capOffsetVal = document.getElementById('capOffsetVal');
const capOpacity = document.getElementById('capOpacity');
const capOpacityVal = document.getElementById('capOpacityVal');
const capColorButtons = Array.from(document.querySelectorAll('#capColors .swatch'));
const capBg = document.getElementById('capBg');
const capFont = document.getElementById('capFont');
const capBold = document.getElementById('capBold');
const capResetBtn = document.getElementById('capResetBtn');
const capPresetButtons = Array.from(document.querySelectorAll('[data-cap-preset]'));

const pipBtn = document.getElementById('pipBtn');
const pipStateEl = document.getElementById('pipState');
const vfBrightness = document.getElementById('vfBrightness');
const vfBrightnessVal = document.getElementById('vfBrightnessVal');
const vfContrast = document.getElementById('vfContrast');
const vfContrastVal = document.getElementById('vfContrastVal');
const vfSaturate = document.getElementById('vfSaturate');
const vfSaturateVal = document.getElementById('vfSaturateVal');
const vfSepia = document.getElementById('vfSepia');
const vfSepiaVal = document.getElementById('vfSepiaVal');
const vfInvert = document.getElementById('vfInvert');
const vfGrayscale = document.getElementById('vfGrayscale');
const vfReset = document.getElementById('vfReset');
const vfPresetButtons = Array.from(document.querySelectorAll('[data-vf-preset]'));
const themePickerButtons = Array.from(document.querySelectorAll('[data-theme-choice]'));

const shortcutHintEl = document.getElementById('shortcutHint');
const bannersEl = document.querySelector('.banners');
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const statusMsg = document.getElementById('statusMsg');
const errorMsg = document.getElementById('errorMsg');

/* ==========================================================================
   Utilities & Validation
   ========================================================================== */

function clamp(num, min, max, fallback) {
  const n = Number(num);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function roundSpeed(val) {
  return Math.round(val * 100) / 100;
}

function normalizePresets(list) {
  if (!Array.isArray(list)) return [...DEFAULT_PRESETS];
  const cleaned = list
    .map((v) => roundSpeed(Number(v)))
    .filter((v) => Number.isFinite(v) && v >= 0.25 && v <= 4.0);
  return [...new Set(cleaned)].sort((a, b) => a - b);
}

function normalizeCaptions(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const color = typeof src.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(src.color)
    ? src.color.toLowerCase()
    : DEFAULT_CAPTIONS.color;
  return {
    size: Math.round(clamp(src.size, 12, 40, DEFAULT_CAPTIONS.size)),
    offset: Math.round(clamp(src.offset, 0, 160, DEFAULT_CAPTIONS.offset)),
    color,
    bg: VALID_BGS.includes(src.bg) ? src.bg : DEFAULT_CAPTIONS.bg,
    opacity: Math.round(clamp(src.opacity, 0, 100, DEFAULT_CAPTIONS.opacity)),
    font: VALID_FONTS.includes(src.font) ? src.font : DEFAULT_CAPTIONS.font,
    bold: Boolean(src.bold)
  };
}

function normalizeVideoFilter(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    brightness: Math.round(clamp(src.brightness, 50, 180, DEFAULT_VIDEO_FILTER.brightness)),
    contrast: Math.round(clamp(src.contrast, 50, 200, DEFAULT_VIDEO_FILTER.contrast)),
    saturate: Math.round(clamp(src.saturate, 0, 200, DEFAULT_VIDEO_FILTER.saturate)),
    sepia: Math.round(clamp(src.sepia, 0, 80, DEFAULT_VIDEO_FILTER.sepia)),
    invert: Boolean(src.invert),
    grayscale: Boolean(src.grayscale)
  };
}

function isUdemyUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'udemy.com' || host.endsWith('.udemy.com');
  } catch {
    return false;
  }
}

function formatTime(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function updateRangeProgress(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const val = Number(input.value);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--progress', `${Math.min(100, Math.max(0, pct))}%`);
}

function syncBannersVisibility() {
  if (!bannersEl) return;
  bannersEl.classList.toggle('has-visible', !errorMsg.hidden || !statusMsg.hidden);
}

function showError(text) {
  errorMsg.textContent = text;
  errorMsg.hidden = false;
  syncBannersVisibility();
}

function clearError() {
  errorMsg.hidden = true;
  syncBannersVisibility();
}

function showStatus(text, autoHideMs = 0) {
  if (statusHideTimer) {
    clearTimeout(statusHideTimer);
    statusHideTimer = null;
  }
  statusMsg.textContent = text;
  statusMsg.hidden = false;
  syncBannersVisibility();
  if (autoHideMs > 0) {
    statusHideTimer = setTimeout(() => {
      statusMsg.hidden = true;
      statusHideTimer = null;
      syncBannersVisibility();
    }, autoHideMs);
  }
}

function clearStatus() {
  if (statusHideTimer) {
    clearTimeout(statusHideTimer);
    statusHideTimer = null;
  }
  statusMsg.hidden = true;
  syncBannersVisibility();
}

function safeJsonParse(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/* ==========================================================================
   Storage Layer (browser/chrome.storage.local + one-time legacy migration)
   ========================================================================== */

async function storageGet(keys) {
  try {
    return await api.storage.local.get(keys);
  } catch {
    return {};
  }
}

async function storageSet(items) {
  try {
    await api.storage.local.set(items);
  } catch {
    // Ignore storage write errors cleanly
  }
}

async function loadAndMigrateStorage() {
  const keys = [
    'migratedV3',
    'presets',
    'speed',
    'theme',
    'activeTab',
    'captionsEnabled',
    'captions',
    'videoFilter'
  ];
  const stored = await storageGet(keys);

  // One-time safe migration from legacy v3 localStorage keys (runs even if background.js seeded defaults)
  if (!stored.migratedV3) {
    const toPersist = { migratedV3: true };

    try {
      const legacyPresetsRaw = localStorage.getItem(LEGACY_PRESETS_KEY);
      if (legacyPresetsRaw !== null) {
        const parsed = safeJsonParse(legacyPresetsRaw);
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
        const parsed = safeJsonParse(legacyCaptionsRaw);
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

  state.presets = Array.isArray(stored.presets)
    ? normalizePresets(stored.presets)
    : [...DEFAULT_PRESETS];

  const savedSpeed = Number(stored.speed);
  state.speed = stored.speed !== null && stored.speed !== undefined && Number.isFinite(savedSpeed) && savedSpeed >= 0.25 && savedSpeed <= 4.0
    ? roundSpeed(savedSpeed)
    : null;

  state.theme = VALID_THEMES.includes(stored.theme) ? stored.theme : 'dark';
  state.activeTab = VALID_TABS.includes(stored.activeTab) ? stored.activeTab : 'speed';
  state.captionsEnabled = typeof stored.captionsEnabled === 'boolean' ? stored.captionsEnabled : true;
  state.captions = normalizeCaptions(stored.captions);
  state.videoFilter = normalizeVideoFilter(stored.videoFilter);
}

/* ==========================================================================
   Messaging Layer (content.js)
   ========================================================================== */

async function sendToUdemyTab(msg) {
  let tab = null;
  try {
    const tabs = await api.tabs.query({ active: true, currentWindow: true });
    tab = tabs[0] || null;
  } catch {
    state.onUdemy = false;
    showError('Switch to an active Udemy tab first.');
    return null;
  }

  if (!tab || !tab.id || !isUdemyUrl(tab.url)) {
    state.onUdemy = false;
    state.hasVideo = false;
    showError('Switch to an active Udemy tab first.');
    return null;
  }

  state.onUdemy = true;
  clearError();

  try {
    return await api.tabs.sendMessage(tab.id, msg);
  } catch {
    // Fallback: content.js may not be injected into pre-existing tabs yet
    try {
      await api.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
      return await api.tabs.sendMessage(tab.id, msg);
    } catch {
      showError('Could not connect to this Udemy tab. Try refreshing the page.');
      return null;
    }
  }
}

/* ==========================================================================
   Rendering Functions
   ========================================================================== */

function renderTheme() {
  rootEl.dataset.theme = state.theme;
  colorSchemeMeta?.setAttribute('content', state.theme === 'light' ? 'light' : 'dark');

  themeIconDark.hidden = state.theme !== 'dark';
  themeIconLight.hidden = state.theme !== 'light';
  themeIconHc.hidden = state.theme !== 'hc';

  const currentIdx = VALID_THEMES.indexOf(state.theme);
  const nextTheme = VALID_THEMES[(currentIdx + 1) % VALID_THEMES.length];
  const label = `Theme: ${THEME_LABELS[state.theme]}. Click to switch to ${THEME_LABELS[nextTheme]}`;
  themeCycleBtn.setAttribute('aria-label', label);
  themeCycleBtn.title = `Theme: ${THEME_LABELS[state.theme]} (next: ${THEME_LABELS[nextTheme]})`;

  themePickerButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === state.theme));
  });
}

function renderTabs(focusTab = false) {
  tabButtons.forEach((btn) => {
    const isSelected = btn.dataset.tab === state.activeTab;
    btn.setAttribute('aria-selected', String(isSelected));
    btn.tabIndex = isSelected ? 0 : -1;
    if (isSelected && focusTab) btn.focus();
  });

  tabPanels.forEach((panel) => {
    panel.hidden = panel.id !== `panel-${state.activeTab}`;
  });
}

function renderSpeedHeader() {
  if (state.hasVideo) {
    currentSpeedEl.textContent = `${Number(state.liveSpeed).toFixed(2)}x`;
    currentSpeedEl.classList.remove('is-idle');
    currentSpeedEl.setAttribute('aria-label', `Current video speed ${Number(state.liveSpeed).toFixed(2)}x`);
  } else {
    currentSpeedEl.textContent = 'No video';
    currentSpeedEl.classList.add('is-idle');
    const defText = state.speed !== null ? `${state.speed.toFixed(2)}x` : '1.00x';
    currentSpeedEl.setAttribute('aria-label', `No active video. Default speed ${defText}`);
  }
}

function renderPresets() {
  const referenceSpeed = state.hasVideo ? state.liveSpeed : (state.speed ?? 1.0);
  presetsEl.replaceChildren();

  if (state.presets.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'empty-note';
    empty.textContent = 'No saved speeds yet. Add one below.';
    presetsEl.appendChild(empty);
    return;
  }

  state.presets.forEach((speed, idx) => {
    const isActive = Math.abs(speed - referenceSpeed) < 0.01;
    const wrap = document.createElement('div');
    wrap.className = isActive ? 'chip-wrap is-active' : 'chip-wrap';

    const chipBtn = document.createElement('button');
    chipBtn.type = 'button';
    chipBtn.className = 'chip-btn';
    chipBtn.textContent = `${speed}x`;
    chipBtn.setAttribute('aria-pressed', String(isActive));
    chipBtn.addEventListener('click', () => handleSetSpeed(speed));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'chip-remove';
    removeBtn.textContent = '×';
    removeBtn.setAttribute('aria-label', `Remove ${speed}x`);
    removeBtn.title = `Remove ${speed}x`;
    removeBtn.addEventListener('click', () => handleRemovePreset(speed, idx));

    wrap.append(chipBtn, removeBtn);
    presetsEl.appendChild(wrap);
  });
}

function renderLoop() {
  const { a, b } = state.loop || { a: null, b: null };
  const hasA = typeof a === 'number' && Number.isFinite(a);
  const hasB = typeof b === 'number' && Number.isFinite(b);

  loopSetABtn.setAttribute('aria-pressed', String(hasA));
  loopSetBBtn.setAttribute('aria-pressed', String(hasB));
  loopClearBtn.disabled = !hasA && !hasB;

  if (!hasA && !hasB) {
    loopStatusEl.textContent = 'Off';
    loopStatusEl.classList.remove('is-active');
  } else if (hasA && !hasB) {
    loopStatusEl.textContent = `A ${formatTime(a)} → —`;
    loopStatusEl.classList.add('is-active');
  } else {
    loopStatusEl.textContent = `${formatTime(a)} → ${formatTime(b)}`;
    loopStatusEl.classList.add('is-active');
  }
}

function renderPip() {
  const canUse = state.hasVideo && state.pipSupported;
  pipBtn.disabled = !canUse;
  pipBtn.setAttribute('aria-pressed', String(canUse && state.pipActive));

  if (!state.onUdemy) {
    pipStateEl.textContent = '';
    pipBtn.title = 'Switch to an active Udemy tab first';
  } else if (!state.hasVideo) {
    pipStateEl.textContent = 'No video';
    pipBtn.title = 'No active video found on this Udemy tab';
  } else if (!state.pipSupported) {
    pipStateEl.textContent = 'Unavailable';
    pipBtn.title = "Picture-in-Picture isn't available via this button — use your browser's built-in video PiP button (e.g. on Firefox)";
  } else if (state.pipActive) {
    pipStateEl.textContent = 'Active';
    pipBtn.title = 'Exit Picture-in-Picture and return video to the lecture page';
  } else {
    pipStateEl.textContent = 'Off';
    pipBtn.title = 'Pop out the lecture video into a floating window';
  }
}

function renderCaptionPreview() {
  const c = state.captions;
  const alpha = (clamp(c.opacity, 0, 100, 92) / 100).toFixed(2);

  capPreviewStage.classList.toggle('is-disabled', !state.captionsEnabled);
  capPreviewOffHint.hidden = state.captionsEnabled;

  // Scale font smoothly for compact preview box
  const previewSize = Math.round(clamp(c.size * 0.56, 10, 20, 13));
  const liftPreview = Math.min(20, Math.round(c.offset / 8));

  capPreviewEl.style.fontSize = `${previewSize}px`;
  capPreviewEl.style.fontFamily = FONT_STACKS[c.font] || FONT_STACKS.sans;
  capPreviewEl.style.fontWeight = c.bold ? '700' : '400';
  capPreviewEl.style.color = c.color;
  capPreviewEl.style.transform = `translateY(-${liftPreview}px)`;

  if (c.bg === 'solid') {
    const alphaNum = clamp(c.opacity, 0, 100, 92) / 100;
    capPreviewEl.style.background = `rgba(10, 11, 15, ${alpha})`;
    capPreviewEl.style.borderRadius = '4px';
    capPreviewEl.style.padding = '2px 8px';
    capPreviewEl.style.textShadow = alphaNum < 0.45
      ? '0 2px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 1)'
      : 'none';
  } else if (c.bg === 'pill') {
    capPreviewEl.style.background = `rgba(14, 15, 19, ${alpha})`;
    capPreviewEl.style.borderRadius = '999px';
    capPreviewEl.style.padding = '2px 10px';
    capPreviewEl.style.textShadow = '0 1px 3px rgba(0, 0, 0, 0.85)';
  } else if (c.bg === 'light') {
    capPreviewEl.style.background = `rgba(255, 255, 255, ${alpha})`;
    capPreviewEl.style.borderRadius = '4px';
    capPreviewEl.style.padding = '2px 8px';
    capPreviewEl.style.textShadow = 'none';
  } else if (c.bg === 'shadow') {
    capPreviewEl.style.background = 'transparent';
    capPreviewEl.style.borderRadius = '0';
    capPreviewEl.style.padding = '0';
    capPreviewEl.style.textShadow = '0 2px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 1)';
  } else {
    capPreviewEl.style.background = 'transparent';
    capPreviewEl.style.borderRadius = '0';
    capPreviewEl.style.padding = '0';
    capPreviewEl.style.textShadow = 'none';
  }
}

function renderCaptions() {
  const c = state.captions;
  capEnabledBtn.setAttribute('aria-pressed', String(state.captionsEnabled));
  capEnabledBtn.textContent = state.captionsEnabled ? 'Enabled' : 'Disabled';

  capSize.value = String(c.size);
  capSizeVal.textContent = `${c.size}px`;
  updateRangeProgress(capSize);

  capOffset.value = String(c.offset);
  capOffsetVal.textContent = `${c.offset}px`;
  updateRangeProgress(capOffset);

  capOpacity.value = String(c.opacity);
  capOpacityVal.textContent = `${c.opacity}%`;
  updateRangeProgress(capOpacity);

  capBg.value = c.bg;
  capFont.value = c.font;
  capBold.setAttribute('aria-pressed', String(c.bold));

  capColorButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.color === c.color));
  });

  capPresetButtons.forEach((btn) => {
    const p = CAPTION_PRESETS[btn.dataset.capPreset];
    const match = p
      && c.color === p.color
      && c.bg === p.bg
      && c.opacity === p.opacity
      && c.bold === p.bold;
    btn.setAttribute('aria-pressed', String(Boolean(match)));
  });

  renderCaptionPreview();
}

function renderVideoFilters() {
  const vf = state.videoFilter;

  vfBrightness.value = String(vf.brightness);
  vfBrightnessVal.textContent = `${vf.brightness}%`;
  updateRangeProgress(vfBrightness);

  vfContrast.value = String(vf.contrast);
  vfContrastVal.textContent = `${vf.contrast}%`;
  updateRangeProgress(vfContrast);

  vfSaturate.value = String(vf.saturate);
  vfSaturateVal.textContent = `${vf.saturate}%`;
  updateRangeProgress(vfSaturate);

  vfSepia.value = String(vf.sepia);
  vfSepiaVal.textContent = `${vf.sepia}%`;
  updateRangeProgress(vfSepia);

  vfInvert.setAttribute('aria-pressed', String(vf.invert));
  vfGrayscale.setAttribute('aria-pressed', String(vf.grayscale));

  vfPresetButtons.forEach((btn) => {
    const p = VIDEO_FILTER_PRESETS[btn.dataset.vfPreset];
    const match = p
      && vf.brightness === p.brightness
      && vf.contrast === p.contrast
      && vf.saturate === p.saturate
      && vf.sepia === p.sepia
      && vf.invert === p.invert
      && vf.grayscale === p.grayscale;
    btn.setAttribute('aria-pressed', String(Boolean(match)));
  });
}

function renderAll() {
  renderTheme();
  renderTabs(false);
  renderSpeedHeader();
  renderPresets();
  renderLoop();
  renderPip();
  renderCaptions();
  renderVideoFilters();
}

/* ==========================================================================
   Action Handlers
   ========================================================================== */

async function setTheme(nextTheme) {
  if (!VALID_THEMES.includes(nextTheme)) return;
  state.theme = nextTheme;
  renderTheme();
  await storageSet({ theme: nextTheme });
}

async function setActiveTab(nextTab, focusTab = false) {
  if (!VALID_TABS.includes(nextTab)) return;
  state.activeTab = nextTab;
  renderTabs(focusTab);
  await storageSet({ activeTab: nextTab });
}

async function handleSetSpeed(speed) {
  const target = speed === null ? 1.0 : roundSpeed(clamp(speed, 0.25, 4.0, 1.0));

  const res = await sendToUdemyTab({
    type: 'SET_SPEED',
    speed: target,
    showOsd: true
  });

  if (!res || !res.ok) return;

  const returnedSpeed = res.speed == null ? 1.0 : roundSpeed(Number(res.speed));
  const normalizedReturned = Number.isFinite(returnedSpeed) ? returnedSpeed : 1.0;
  state.speed = normalizedReturned === 1.0 ? null : normalizedReturned;

  if (res.hasVideo) {
    state.hasVideo = true;
    state.liveSpeed = normalizedReturned;
    clearStatus();
  } else {
    state.hasVideo = false;
    const savedLabel = state.speed === null ? '1.00x' : `${state.speed.toFixed(2)}x`;
    showStatus(`No active video on this tab — saved ${savedLabel} as default.`);
  }

  renderSpeedHeader();
  renderPresets();
  renderPip();
}

async function handleStepSpeed(delta) {
  const res = await sendToUdemyTab({ type: 'STEP_SPEED', delta });
  if (!res || !res.ok) return;

  const returnedSpeed = res.speed == null ? 1.0 : roundSpeed(Number(res.speed));
  const normalizedReturned = Number.isFinite(returnedSpeed) ? returnedSpeed : 1.0;

  if (res.hasVideo) {
    state.hasVideo = true;
    state.liveSpeed = normalizedReturned;
    state.speed = normalizedReturned === 1.0 ? null : normalizedReturned;
    clearStatus();
  } else {
    state.hasVideo = false;
    state.speed = normalizedReturned === 1.0 ? null : normalizedReturned;
    showStatus(`No active video on this tab — default speed is ${normalizedReturned.toFixed(2)}x.`);
  }

  renderSpeedHeader();
  renderPresets();
  renderPip();
}

async function handleRemovePreset(speedToRemove, index) {
  state.presets = state.presets.filter((p) => p !== speedToRemove);
  await storageSet({ presets: state.presets });
  renderPresets();

  // Restore focus to neighbor chip button or custom speed input
  const remainingBtns = Array.from(presetsEl.querySelectorAll('.chip-btn'));
  if (remainingBtns.length > 0) {
    const focusIdx = Math.min(index, remainingBtns.length - 1);
    remainingBtns[focusIdx].focus();
  } else {
    speedInput.focus();
  }
}

async function handleSeek(seconds) {
  const res = await sendToUdemyTab({ type: 'SEEK_BY', seconds });
  if (!res) return;
  if (!res.ok) {
    showStatus(res.error || 'Could not seek video.', 3000);
    return;
  }
  if (!res.hasVideo) {
    showStatus('No active video on this tab to seek.', 3000);
  }
}

async function handleLoopAction(action) {
  const res = await sendToUdemyTab({ type: 'LOOP_ACTION', action });
  if (!res) return;
  if (!res.ok) {
    showStatus(res.error || 'Could not update A–B loop.', 3000);
    return;
  }
  if (!res.hasVideo) {
    showStatus('No active video on this tab for A–B loop.', 3000);
    return;
  }
  state.hasVideo = true;
  state.loop = res.loop && typeof res.loop === 'object'
    ? { a: res.loop.a ?? null, b: res.loop.b ?? null }
    : { a: null, b: null };
  clearStatus();
  renderLoop();
}

async function handleTogglePip() {
  const res = await sendToUdemyTab({ type: 'TOGGLE_PIP' });
  if (!res) return;

  if (typeof res.hasVideo === 'boolean') {
    state.hasVideo = res.hasVideo;
  }
  if (res.pipSupported !== undefined || res.pipEnabled !== undefined) {
    state.pipSupported = Boolean(res.pipSupported ?? res.pipEnabled);
  }
  if (res.pipActive !== undefined) {
    state.pipActive = Boolean(res.pipActive);
  }

  if (!res.ok) {
    renderPip();
    showStatus(res.error || 'Could not toggle Picture-in-Picture.', 3500);
    return;
  }
  if (!res.hasVideo) {
    state.pipActive = false;
    showStatus('No active video on this tab.', 3000);
  } else if (res.error) {
    showStatus(res.error, 3500);
  }
  renderPip();
}

function flushPendingSaves() {
  const batch = {};
  if (capSaveTimer) {
    clearTimeout(capSaveTimer);
    capSaveTimer = null;
    batch.captions = state.captions;
  }
  if (vfSaveTimer) {
    clearTimeout(vfSaveTimer);
    vfSaveTimer = null;
    batch.videoFilter = state.videoFilter;
  }
  if (Object.keys(batch).length > 0) {
    storageSet(batch);
  }
}

function scheduleSaveCaptions(immediate = false) {
  if (capSaveTimer) {
    clearTimeout(capSaveTimer);
    capSaveTimer = null;
  }
  if (immediate) {
    storageSet({ captions: state.captions });
    return;
  }
  capSaveTimer = setTimeout(() => {
    capSaveTimer = null;
    storageSet({ captions: state.captions });
  }, 60);
}

function scheduleSaveVideoFilter(immediate = false) {
  if (vfSaveTimer) {
    clearTimeout(vfSaveTimer);
    vfSaveTimer = null;
  }
  if (immediate) {
    storageSet({ videoFilter: state.videoFilter });
    return;
  }
  vfSaveTimer = setTimeout(() => {
    vfSaveTimer = null;
    storageSet({ videoFilter: state.videoFilter });
  }, 80);
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */

themeCycleBtn.addEventListener('click', () => {
  const idx = VALID_THEMES.indexOf(state.theme);
  const next = VALID_THEMES[(idx + 1) % VALID_THEMES.length];
  setTheme(next);
});

themePickerButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    setTheme(btn.dataset.themeChoice);
  });
});

// WAI-ARIA Tablist mouse & keyboard navigation
tabButtons.forEach((btn, index) => {
  btn.addEventListener('click', () => {
    setActiveTab(btn.dataset.tab, false);
  });

  btn.addEventListener('keydown', (e) => {
    let targetIdx = -1;
    if (e.key === 'ArrowRight') {
      targetIdx = (index + 1) % tabButtons.length;
    } else if (e.key === 'ArrowLeft') {
      targetIdx = (index - 1 + tabButtons.length) % tabButtons.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = tabButtons.length - 1;
    }
    if (targetIdx !== -1) {
      e.preventDefault();
      setActiveTab(tabButtons[targetIdx].dataset.tab, true);
    }
  });
});

// Speed fine step bar
document.querySelectorAll('.step-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const delta = Number(btn.dataset.step);
    if (Number.isFinite(delta)) handleStepSpeed(delta);
  });
});

// Add custom speed form
addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const val = parseFloat(speedInput.value);
  if (!Number.isFinite(val) || val < 0.25 || val > 4.0) {
    showStatus('Enter a speed between 0.25 and 4.0.', 3000);
    speedInput.focus();
    return;
  }
  const rounded = roundSpeed(val);
  state.presets = normalizePresets([...state.presets, rounded]);
  await storageSet({ presets: state.presets });
  renderPresets();
  speedInput.value = '';
  await handleSetSpeed(rounded);
});

// Quick skip buttons
document.querySelectorAll('[data-seek]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const seconds = Number(btn.dataset.seek);
    if (Number.isFinite(seconds)) handleSeek(seconds);
  });
});

// A-B Loop buttons
loopSetABtn.addEventListener('click', () => handleLoopAction('setA'));
loopSetBBtn.addEventListener('click', () => handleLoopAction('setB'));
loopClearBtn.addEventListener('click', () => handleLoopAction('clear'));

// Captions controls
capEnabledBtn.addEventListener('click', async () => {
  state.captionsEnabled = !state.captionsEnabled;
  renderCaptions();
  await storageSet({ captionsEnabled: state.captionsEnabled });
});

capPresetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = CAPTION_PRESETS[btn.dataset.capPreset];
    if (!preset) return;
    state.captions = normalizeCaptions({ ...state.captions, ...preset });
    state.captionsEnabled = true;
    renderCaptions();
    if (capSaveTimer) {
      clearTimeout(capSaveTimer);
      capSaveTimer = null;
    }
    storageSet({ captionsEnabled: true, captions: state.captions });
  });
});

capSize.addEventListener('input', () => {
  state.captions.size = Math.round(clamp(capSize.value, 12, 40, DEFAULT_CAPTIONS.size));
  renderCaptions();
  scheduleSaveCaptions(false);
});
capSize.addEventListener('change', () => scheduleSaveCaptions(true));

capOffset.addEventListener('input', () => {
  state.captions.offset = Math.round(clamp(capOffset.value, 0, 160, DEFAULT_CAPTIONS.offset));
  renderCaptions();
  scheduleSaveCaptions(false);
});
capOffset.addEventListener('change', () => scheduleSaveCaptions(true));

capOpacity.addEventListener('input', () => {
  state.captions.opacity = Math.round(clamp(capOpacity.value, 0, 100, DEFAULT_CAPTIONS.opacity));
  renderCaptions();
  scheduleSaveCaptions(false);
});
capOpacity.addEventListener('change', () => scheduleSaveCaptions(true));

capColorButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const chosen = btn.dataset.color;
    state.captions.color = chosen;
    // Smart UX: avoid black-on-dark invisible captions
    if (chosen === '#000000' && (state.captions.bg === 'solid' || state.captions.bg === 'pill')) {
      state.captions.bg = 'light';
      showStatus('Switched backdrop to Light for contrast.', 2800);
    }
    renderCaptions();
    scheduleSaveCaptions(true);
  });
});

capBg.addEventListener('change', () => {
  if (VALID_BGS.includes(capBg.value)) {
    state.captions.bg = capBg.value;
    renderCaptions();
    scheduleSaveCaptions(true);
  }
});

capFont.addEventListener('change', () => {
  if (VALID_FONTS.includes(capFont.value)) {
    state.captions.font = capFont.value;
    renderCaptions();
    scheduleSaveCaptions(true);
  }
});

capBold.addEventListener('click', () => {
  state.captions.bold = !state.captions.bold;
  renderCaptions();
  scheduleSaveCaptions(true);
});

capResetBtn.addEventListener('click', () => {
  state.captions = { ...DEFAULT_CAPTIONS };
  state.captionsEnabled = true;
  renderCaptions();
  if (capSaveTimer) {
    clearTimeout(capSaveTimer);
    capSaveTimer = null;
  }
  storageSet({ captionsEnabled: true, captions: state.captions });
  showStatus('Captions reset to defaults.', 2000);
});

// Video & UI controls
pipBtn.addEventListener('click', handleTogglePip);

vfPresetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = VIDEO_FILTER_PRESETS[btn.dataset.vfPreset];
    if (!preset) return;
    state.videoFilter = normalizeVideoFilter(preset);
    renderVideoFilters();
    scheduleSaveVideoFilter(true);
  });
});

vfBrightness.addEventListener('input', () => {
  state.videoFilter.brightness = Math.round(clamp(vfBrightness.value, 50, 180, 100));
  renderVideoFilters();
  scheduleSaveVideoFilter(false);
});
vfBrightness.addEventListener('change', () => scheduleSaveVideoFilter(true));

vfContrast.addEventListener('input', () => {
  state.videoFilter.contrast = Math.round(clamp(vfContrast.value, 50, 200, 100));
  renderVideoFilters();
  scheduleSaveVideoFilter(false);
});
vfContrast.addEventListener('change', () => scheduleSaveVideoFilter(true));

vfSaturate.addEventListener('input', () => {
  state.videoFilter.saturate = Math.round(clamp(vfSaturate.value, 0, 200, 100));
  renderVideoFilters();
  scheduleSaveVideoFilter(false);
});
vfSaturate.addEventListener('change', () => scheduleSaveVideoFilter(true));

vfSepia.addEventListener('input', () => {
  state.videoFilter.sepia = Math.round(clamp(vfSepia.value, 0, 80, 0));
  renderVideoFilters();
  scheduleSaveVideoFilter(false);
});
vfSepia.addEventListener('change', () => scheduleSaveVideoFilter(true));

vfInvert.addEventListener('click', () => {
  state.videoFilter.invert = !state.videoFilter.invert;
  renderVideoFilters();
  scheduleSaveVideoFilter(true);
});

vfGrayscale.addEventListener('click', () => {
  state.videoFilter.grayscale = !state.videoFilter.grayscale;
  renderVideoFilters();
  scheduleSaveVideoFilter(true);
});

vfReset.addEventListener('click', () => {
  state.videoFilter = { ...DEFAULT_VIDEO_FILTER };
  renderVideoFilters();
  scheduleSaveVideoFilter(true);
  showStatus('Video filters reset to normal.', 2000);
});

// Flush any pending debounced slider writes when popup closes
window.addEventListener('pagehide', flushPendingSaves);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushPendingSaves();
});

/* ==========================================================================
   Initialization
   ========================================================================== */

const SHORTCUT_ORDER = [
  { name: 'speed-down', label: 'slower' },
  { name: 'speed-up', label: 'faster' },
  { name: 'speed-reset', label: 'reset' },
  { name: 'toggle-pip', label: 'PiP' },
  { name: 'toggle-video-contrast', label: 'contrast' }
];

const SHORTCUT_KEY_DISPLAY = {
  Comma: ',',
  Period: '.',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'Space',
  Command: '⌘',
  MacCtrl: 'Ctrl'
};

function formatShortcutParts(shortcut) {
  const trimmed = shortcut.trim();
  if (!trimmed.includes('+')) return [trimmed];
  const hasTrailingPlus = trimmed.endsWith('++') || trimmed.endsWith('+');
  const parts = trimmed
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => SHORTCUT_KEY_DISPLAY[part] || part);
  if (hasTrailingPlus) parts.push('+');
  return parts;
}

function renderShortcuts(commands) {
  if (!shortcutHintEl) return;
  if (!Array.isArray(commands)) {
    shortcutHintEl.textContent = 'Shortcuts customizable in extension settings';
    return;
  }

  const byName = new Map();
  commands.forEach((cmd) => {
    if (cmd && typeof cmd.name === 'string' && typeof cmd.shortcut === 'string' && cmd.shortcut.trim()) {
      byName.set(cmd.name, cmd.shortcut.trim());
    }
  });

  const bound = SHORTCUT_ORDER
    .filter((entry) => byName.has(entry.name))
    .map((entry) => ({ ...entry, shortcut: byName.get(entry.name) }));

  shortcutHintEl.replaceChildren();
  if (bound.length === 0) {
    shortcutHintEl.textContent = 'No shortcuts bound — set in extension shortcuts';
    return;
  }

  bound.forEach((entry) => {
    const item = document.createElement('span');
    item.className = 'shortcut-item';

    const parts = formatShortcutParts(entry.shortcut);
    parts.forEach((keyText, idx) => {
      if (idx > 0) {
        item.appendChild(document.createTextNode('+'));
      }
      const kbd = document.createElement('kbd');
      kbd.textContent = keyText;
      item.appendChild(kbd);
    });

    const label = document.createElement('span');
    label.className = 'shortcut-label';
    label.textContent = entry.label;
    item.appendChild(label);

    shortcutHintEl.appendChild(item);
  });
}

(async function init() {
  await loadAndMigrateStorage();
  renderAll();

  try {
    const commands = await api.commands?.getAll?.();
    renderShortcuts(commands);
  } catch {
    renderShortcuts(null);
  }

  const res = await sendToUdemyTab({ type: 'GET_STATE' });
  if (res && res.ok) {
    state.hasVideo = Boolean(res.hasVideo);
    if (state.hasVideo) {
      const live = Number(res.speed);
      state.liveSpeed = Number.isFinite(live) && live >= 0.25 && live <= 4.0 ? roundSpeed(live) : 1.0;
      clearStatus();
    } else {
      const savedDef = state.speed !== null ? `${state.speed.toFixed(2)}x` : '1.00x';
      showStatus(`No active video on this tab (default: ${savedDef}).`);
    }
    state.pipActive = Boolean(res.pipActive);
    state.pipSupported = Boolean(res.pipSupported ?? res.pipEnabled);
    state.loop = res.loop && typeof res.loop === 'object'
      ? { a: res.loop.a ?? null, b: res.loop.b ?? null }
      : { a: null, b: null };

    renderSpeedHeader();
    renderPresets();
    renderLoop();
    renderPip();
  } else {
    renderSpeedHeader();
    renderPip();
  }
})();
