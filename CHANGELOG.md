# Changelog

All notable changes to **Udemy Turbo Speed** are documented in this file.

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
