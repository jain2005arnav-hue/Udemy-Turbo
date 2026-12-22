# Changelog

All notable changes to **Udemy Turbo Speed** are documented in this file.

## [6.1] - 2026-12-22

### Fixed
- **Popup Module MIME Compatibility (Opera GX & All Browsers):** Switched the Vite production popup build to a classic self-contained IIFE bundle (`assets/popup.js` + `assets/popup.css`) loaded via `<script defer src="./assets/popup.js"></script>` with zero `type="module"` or `crossorigin` attributes, eliminating strict module MIME errors across Chrome, Edge, Brave, Opera, Opera GX, Vivaldi, Arc, Firefox, Zen, LibreWolf, Waterfox, Floorp, Ungoogled Chromium, and Orion.
- **Prevented Accidental Root Unpacked Loading:** Renamed root `manifest.json` to `manifest.source.json` so browsers cannot silently load the uncompiled repository root (`/src/main.tsx`) instead of `dist/chrome/` or `dist/firefox/`.
- **Firefox for Android & Partial-Shim Guard:** Guarded `api.commands?.onCommand`, `api.tabs?.onActivated`, and `api.tabs?.onUpdated` listeners in `background.js`, added `Array.isArray(tabs)` guard in `src/lib/extensionApi.ts`, and added a `DOMContentLoaded` mount fallback in `src/main.tsx`.
- **Stricter Build Verifier:** `scripts/build.mjs` now rejects `type="module"`, `crossorigin`, `.tsx` references in built `popup.html`, and unreplaced `process.env` or top-level `import`/`export` in `assets/popup.js`.

## [6.0] - 2026-12-22

### Added
- **Vite + React 19 + Tailwind CSS v3.4 + TypeScript Popup:** Migrated the 3-tab popup UI (`Speed`, `Captions`, `Video & UI`) to modular React components (`src/components/*`, `src/App.tsx`), strict TypeScript (`src/types.ts`), shared constants/utilities (`src/lib/*`), and Tailwind CSS v3.4 + PostCSS/Autoprefixer — keeping `minimum_chrome_version: "102"` with zero browser floor regression.
- **Vitest Unit Tests (`src/__tests__/utils.test.ts`):** Added a Node-env unit test suite covering speed clamping/rounding/normalization, preset sanitization, caption & video filter validation, URL host verification, time & shortcut formatting, slider progress, preset matching, caption preview styles, and theme cycling.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Added automated checks (`typecheck`, `test`, `check`, and `build`) on pushes and pull requests to `main`, uploading `dist/chrome` and `dist/firefox` as build artifacts.

### Changed
- **Programmatic Dual-Target Build (`scripts/build.mjs`):** Upgraded the build orchestrator to invoke Vite programmatically into `dist/chrome/`, copy the built `popup.html` + `assets/` into `dist/firefox/`, copy standalone `background.js`, `content.js`, `LICENSE`, and `icons/*.png` verbatim into both targets, derive `dist/firefox/manifest.json`, and run strict post-build verification (non-empty files, every `src=`/`href=` asset referenced by `popup.html`, zero inline `<script>` bodies, and manifest invariants for both Chromium and Firefox).
- **Standalone Engine Unchanged:** Kept `background.js` and `content.js` as pure standalone JS for instant cold start, minimal overhead on Udemy pages, and straightforward review.
- **Documentation & `.gitignore`:** Added `node_modules/` to `.gitignore`; updated `README.md` (v6.0 architecture, Tailwind v3.4 rationale, `pnpm` build/test/check commands, `dist/` install paths, updated project structure, and Firefox AMO source-code review instructions), `PRIVACY.md`, and `SECURITY.md`.

## [5.0] - 2026-12-22

### Added
- **Dual Chromium & Firefox MV3 Build (`scripts/build.mjs`):** Zero-dependency Node ESM build script generating `dist/chrome/` (pure Chromium MV3; repo root remains directly loadable unpacked) and `dist/firefox/` (derived manifest using `background.scripts`, stripping `minimum_chrome_version`).
- **Firefox Manifest Metadata:** Added `browser_specific_settings.gecko` (`strict_min_version: "140.0"`, `data_collection_permissions: { required: ["none"] }`) and `browser_specific_settings.gecko_android` (`strict_min_version: "142.0"`) to `dist/firefox/manifest.json`.
- **macOS Shortcut Glyph Display:** Mapped `Command` (`⌘`) and `MacCtrl` (`Ctrl`) in `SHORTCUT_KEY_DISPLAY` for cleaner macOS Firefox shortcut labels.
- **Expanded Docs & Repo Hygiene:** Updated `README.md` with v5.0 Chromium & Firefox build/install guides, expanded browser matrix (Edge, Vivaldi, Arc, Firefox, Firefox forks, Ungoogled Chromium, Orion, Safari), Edge/Vivaldi/Firefox troubleshooting, and store publishing notes. Updated `PRIVACY.md` and `SECURITY.md`, and added `dist/`, `web-ext-artifacts/`, `*.xpi`, and `*.zip` to `.gitignore`.

### Changed
- **Cross-Browser WebExtensions API Namespace:** Switched `background.js`, `content.js`, and `popup.js` to `const api = globalThis.browser ?? globalThis.chrome;`.
- **Firefox Range Sliders & Scrollbars:** Added separate `::-moz-range-track`, `::-moz-range-progress`, `::-moz-range-thumb`, `::-moz-focus-outer`, `prefers-reduced-motion`, and `forced-colors` rules in `popup.css`, and wrapped `scrollbar-width`/`scrollbar-color` inside `@supports not selector(::-webkit-scrollbar)` so Chromium keeps its custom scrollbar styling.
- **PiP Fallback Copy:** Updated unavailable PiP messaging and popup button tooltip to point users toward their browser's built-in video PiP button (e.g. on Firefox and Android).

### Fixed
- **Seek Readiness Guard (`SEEK_BY`):** Checked `readyState >= 1` and wrapped `currentTime` assignment in `try/catch` to avoid `InvalidStateError` on unloaded videos.
- **Detached Video Timer Guard:** Added `target.isConnected` check inside `onMediaEvent`'s delayed speed fightback timeout.
- **Caption Font Map Sync:** Aligned `FONT_MAP` in `content.js` with `popup.js` (`"Inter"` in `sans`, `Tahoma` in `readable`).
- **Preset Save UI Refresh (`addForm`):** Called `renderPresets()` immediately after saving presets so newly added presets appear right away even on non-Udemy tabs.
- **Object Default Cloning:** Shallow-copied object defaults (e.g. `videoFilter`) during `onInstalled` seeding in `background.js` so defaults are not shared by reference.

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
