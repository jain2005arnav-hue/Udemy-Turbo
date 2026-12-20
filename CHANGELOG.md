# Changelog

All notable changes to **Udemy Turbo Speed** are documented in this file.

## [4.1] - 2026-12-21

### Added
- **Cross-Browser Compatibility (Chrome, Brave, Opera, Opera GX):** Added `minimum_chrome_version: "102"` and `homepage_url` in `manifest.json`, plus a **Supported Browsers** table and **Browser Tips & Troubleshooting** section in `README.md` (covering Brave Widevine DRM, Opera/GX RGX & Video Popout behavior, and the Windows `Ctrl+Shift+0` hotkey conflict).
- **Dynamic Shortcut Display:** Popup reflects customized browser keybindings dynamically from `chrome.commands`.
- **External PiP Event Tracking:** Attached `enterpictureinpicture` and `leavepictureinpicture` listeners to the observed `<video>` (cleaned up on video swap) so external PiP toggles stay accurately tracked.

### Changed
- **CSS Compatibility:** Removed `:has()` usage in the popup for broader compatibility with older Chromium/Opera GX engines.
- **Force Dark Pages Protection:** Added `colorScheme: 'dark'`, `textTransform: 'none'`, `whiteSpace: 'nowrap'`, and `boxSizing: 'border-box'` to `#udemy-turbo-osd` so Opera GX Force Dark Pages cannot invert it and Udemy CSS cannot distort it.
- **Widevine / RGX Video Filter Safety:** Removed `will-change: filter !important;` and `transform: translateZ(0) !important;` from `#udemy-turbo-video-filter` to avoid pinned VRAM layers and DRM black-frames/flicker; retained full `<style>` tag removal at neutral defaults so Opera GX RGX / Lucid Mode and hardware overlay decoding stay untouched.

### Fixed
- **OSD Fullscreen Host:** Checked `document.fullscreenElement || document.webkitFullscreenElement` and fell back to `document.body || document.documentElement` when the fullscreen element is a bare `<video>` tag.
- **PiP Hardening:** Feature-detected `document.exitPictureInPicture` and `video.requestPictureInPicture`, verified `readyState >= 1` before requesting PiP, added actionable `NotAllowedError` guidance, and returned `pipSupported` and `pipActive` consistently across all `TOGGLE_PIP` responses.
- **Service Worker Guards:** Added string/empty guard in `isUdemyUrl(rawUrl)` and feature-detected `chrome.action.setBadgeTextColor?.(...)` inside `try/catch` for Chromium < 110 safety.

## [4.0] - 2026-12-21

### Added
- **Popup Theme Switcher:** Three WCAG AA/AAA-verified themes (**Dark**, **Light**, and **High Contrast**) via the header quick-cycle button and the **Video & UI** tab.
- **Video Color & Contrast Filters:** Brightness, contrast, saturation, warmth (sepia), invert slides, and grayscale controls with five presets (**Normal**, **Brighter**, **High Contrast**, **Night / Warm**, **Dark Slides**). Applied only to `<video>` so HTML captions remain crisp; stylesheet is removed at defaults to preserve hardware overlay decoding.
- **Enhanced Captions:** On/off toggle, live mini preview, four accessible presets (**Solid**, **Yellow HC**, **Soft Pill**, **Paper**), background opacity slider, **Light** backdrop mode, and four font choices (`Sans`, `Readable`, `Mono`, `Serif`).
- **Playback Utilities:** Fine speed steps (`-0.25`, `-0.05`, `1.00x`, `+0.05`, `+0.25`), quick skip buttons (`-30s` to `+30s`), **A–B Loop** (auto-cleared on lecture navigation), and **Picture-in-Picture (PiP)**.
- **3-Tab Popup Interface:** WAI-ARIA tabbed navigation (**Speed**, **Captions**, **Video & UI**) with keyboard support (`ArrowLeft`/`ArrowRight`, `Home`/`End`).
- **Auto-Apply Content Script:** Declarative `content.js` scoped to `*://*.udemy.com/*` with live `chrome.storage.local` syncing across reloads and SPA lecture changes.
- **Static Extension Icons:** Bundled `16x16`, `32x32`, `48x48`, and `128x128` PNG icons in `icons/`.
- **Optional Shortcuts:** Unbound `toggle-pip` and `toggle-video-contrast` commands configurable at `chrome://extensions/shortcuts`.

### Changed
- Migrated storage from popup `localStorage` to `chrome.storage.local` with one-time v3 preset/caption migration.
- Replaced duplicated script injection logic in `background.js` and `popup.js` with a single `content.js` source of truth.
- Refactored `background.js` to be stateless with top-level MV3 listeners and removed runtime `OffscreenCanvas` icon drawing.

### Fixed
- Prevented popup clicks on non-Udemy tabs from mutating global speed or background Udemy tabs.
- Added `chrome.tabs.onUpdated` badge synchronization for same-tab navigation onto/away from Udemy.
- Guarded `init()` vs `onMessage` races and async `ratechange` fightback retries with a per-video `WeakMap` limit.
- Fixed black swatch active border override, dark-theme control border contrast, caption double-padding, and lost slider updates on fast popup close.
- Tightened Udemy URL checks to require `http:`/`https:` and exact hostname matching.

## [3.1] - 2026-12-20

### Added
- Keyboard shortcuts (`Ctrl+Shift+,`, `Ctrl+Shift+.`, `Ctrl+Shift+0`), fullscreen-safe OSD speed toast, toolbar speed badge, and initial custom caption controls.

## [3.0] - 2026-12-05

### Added
- Initial least-privilege Manifest V3 Udemy playback speed controller with dark popup UI and customizable speed presets.
