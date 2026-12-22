<p align="center">
  <img src="icons/icon-128.png" width="76" height="76" alt="Udemy Turbo Speed icon" />
</p>

<h1 align="center">Udemy Turbo Speed v6.1</h1>

<p align="center">
  A lightweight, privacy-first Manifest V3 extension for Chromium &amp; Firefox with a modern <strong>Vite + React 19 + Tailwind CSS v3.4 + TypeScript</strong> popup — bringing custom playback speeds, skip &amp; A–B loop, PiP, caption contrast, video color/contrast filters, and three popup themes.
</p>

<p align="center">
  <strong>Manifest V3 (Chromium &amp; Firefox)</strong> &middot;
  <strong>Zero Telemetry</strong> &middot;
  <strong>Udemy-Only Scope</strong> &middot;
  <a href="LICENSE"><strong>MIT License</strong></a>
</p>

## About

Udemy's built-in player caps speed at `2.0x` and offers limited caption and visual controls. **Udemy Turbo Speed** gives you precision speed presets up to `4.00x`, keeps your chosen speed across lecture changes, lets you brighten or boost video contrast (or invert bright slides for dark mode), upgrades caption readability, and adds quick study tools like A–B looping and Picture-in-Picture — all stored locally on your device.

## Screenshots & Demo

> Screenshots and a short demo GIF are coming soon! Drop your captures into [`docs/screenshots/`](docs/screenshots/) and uncomment the lines below to showcase the popup and themes.

<!--
### Speed Controls & A–B Loop
![Speed tab showing presets, skip buttons, and A–B loop controls](docs/screenshots/speed-tab.png)

### Caption Contrast & Live Preview
![Captions tab with live preview, presets, backdrop, and color swatches](docs/screenshots/captions-tab.png)

### Video Color & Contrast Filters
![Video filters tab with brightness, contrast, saturation, warmth, and Dark Slides preset](docs/screenshots/video-filters-tab.png)

### Popup Themes (Dark · Light · High Contrast)
![Side-by-side comparison of Dark, Light, and High Contrast popup themes](docs/screenshots/themes-comparison.png)

### Quick Demo
![Udemy Turbo Speed in action](docs/screenshots/demo.gif)
-->

## Architecture (v6.0)

- **Popup UI:** Built with **Vite 6 + React 19 + Tailwind CSS v3.4 + TypeScript** and unit-tested with **Vitest**.
  - **Why Tailwind CSS v3.4?** Tailwind v4 relies on `color-mix()` and `oklch()` (Chrome 111+). Staying on Tailwind v3.4 with PostCSS + Autoprefixer preserves `minimum_chrome_version: "102"` with **zero browser floor regression** while keeping the build fast and predictable.
- **Engine & Background:** `background.js` and `content.js` remain **pure standalone JavaScript**, copied verbatim into both `dist/chrome/` and `dist/firefox/` for instant cold start, zero React overhead on Udemy pages, and straightforward security review.

## Features

- **Speed Controls & Fightback**
  - Customizable speed presets (default: `1.25x`, `1.5x`, `1.75x`, `2.0x`, `2.25x`, `2.5x`, `3.0x`) and fine control from `0.25x` to `4.00x`.
  - Automatically re-applies your chosen playback rate if Udemy resets it on play, metadata load, or lecture change.
  - Fullscreen-safe on-screen display (OSD) pill and toolbar badge showing your active speed.
- **Skip & A–B Loop**
  - Quick seek/skip forward and backward directly from the popup (`-30s` to `+30s`).
  - Set loop points **A** and **B** to repeat tricky explanations seamlessly; automatically clears on lecture navigation.
- **Picture-in-Picture (PiP)**
  - Toggle native Picture-in-Picture on Udemy videos from the popup or via a custom shortcut (falls back cleanly with guidance to use the browser's built-in PiP button where the W3C PiP API is unavailable, such as Firefox/Android).
- **Caption Contrast & Styling**
  - Toggle custom caption styling on or off with live preview.
  - Pick from four caption presets (`Solid`, `Yellow HC`, `Soft Pill`, `Paper`), adjust backdrop mode (`Solid`, `Pill`, `Light`, `Shadow`, `None`), opacity, text color, font (`Sans`, `Readable`, `Mono`, `Serif`), bold weight, font size, and vertical lift offset.
- **Video Color & Contrast Filters**
  - Adjust brightness, contrast, saturation, sepia, grayscale, and invert (great for dark-slides mode or high-contrast viewing).
  - Filters apply **only** to the `<video>` element so HTML captions and player controls stay crisp and unaffected.
  - Removing all adjustments removes the stylesheet entirely to preserve hardware video decoding performance.
- **Popup Themes**
  - Switch between three WCAG AA/AAA-verified popup themes: **Dark**, **Light**, and **High Contrast**.

## Supported Browsers

Requires Chromium **102+** (`minimum_chrome_version: "102"`) or Firefox **140+** (`strict_min_version: "140.0"`, Android **142.0**).

| Browser | Extensions Page | Keyboard Shortcuts Page | Build Target |
| --- | --- | --- | --- |
| **Google Chrome** | `chrome://extensions` | `chrome://extensions/shortcuts` | `dist/chrome` |
| **Microsoft Edge** | `edge://extensions` | `edge://extensions/shortcuts` | `dist/chrome` |
| **Brave** | `brave://extensions` | `brave://extensions/shortcuts` | `dist/chrome` |
| **Opera** | `opera://extensions` | `opera://extensions/shortcuts` | `dist/chrome` |
| **Opera GX** | `opera://extensions` | `opera://extensions/shortcuts` | `dist/chrome` |
| **Vivaldi** | `vivaldi://extensions` | `vivaldi://extensions` → Keyboard Shortcuts | `dist/chrome` |
| **Arc** | `chrome://extensions` | `chrome://extensions/shortcuts` | `dist/chrome` |
| **Mozilla Firefox** | `about:debugging#/runtime/this-firefox` | `about:addons` → gear → Manage Extension Shortcuts | `dist/firefox` (140+) |
| **Firefox Forks** (Zen Browser, LibreWolf, Waterfox, Floorp) | `about:debugging#/runtime/this-firefox` | `about:addons` → gear → Manage Extension Shortcuts | `dist/firefox` |
| **Ungoogled Chromium** | `chrome://extensions` | `chrome://extensions/shortcuts` | `dist/chrome` (load unpacked) |
| **Orion (Kagi)** | Built-in WebExtension manager | Built-in extension settings | CWS/AMO compatibility (best-effort) |
| **Safari** | Safari Settings → Extensions | N/A | Not directly supported (requires macOS + Xcode `safari-web-extension-converter` + native container app; $99/yr to distribute) |

## Keyboard Shortcuts

Default shortcuts (customizable at your browser's extension shortcuts page, e.g. `chrome://extensions/shortcuts`, `edge://extensions/shortcuts`, `brave://extensions/shortcuts`, `opera://extensions/shortcuts`, `vivaldi://extensions` → Keyboard Shortcuts, or Firefox `about:addons` → gear → **Manage Extension Shortcuts**):

| Command | Default Shortcut | Action |
| --- | --- | --- |
| `speed-down` | `Ctrl+Shift+,` | Decrease video speed by `0.25x` |
| `speed-up` | `Ctrl+Shift+.` | Increase video speed by `0.25x` |
| `speed-reset` | `Ctrl+Shift+0` | Reset video speed to `1.00x` |
| `toggle-pip` | Unbound (optional) | Toggle Picture-in-Picture on Udemy video |
| `toggle-video-contrast` | Unbound (optional) | Toggle High Contrast video filter preset |

## Privacy & Permissions

- **Local storage only:** All settings and presets stay in `chrome.storage.local` / `browser.storage.local` on your device. No analytics, tracking, or external network requests. The Firefox manifest declares `data_collection_permissions: { required: ["none"] }`. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).
- **Udemy-only scope:** Content scripts and host permissions are restricted strictly to `*://*.udemy.com/*`.

| Permission | Why It's Needed |
| --- | --- |
| `storage` | Persist speed presets, theme, caption styles, and video filters locally. |
| `activeTab` | Interact with the active Udemy lecture tab when using the popup or shortcuts. |
| `scripting` | Fallback injection into already-open Udemy tabs right after install or update. |

## Quick Install (Pre-Built ZIP — No Coding Required)

Download the ready-to-load extension from the **[Latest Release](https://github.com/jain2005arnav-hue/Udemy-Turbo/releases/latest)**:

1. **Download ZIP** — Grab `Udemy-Turbo-v*-chrome.zip` (for Chrome, Opera GX, Opera, Edge, Brave, Vivaldi, Arc, Ungoogled Chromium) or `Udemy-Turbo-v*-firefox.zip` (for Firefox & forks) from the latest release.
2. **Extract** — Unzip it to a permanent folder (so `manifest.json` sits directly inside the extracted folder).
3. **Open extensions page & enable Developer mode** — Go to `chrome://extensions` (or `edge://extensions`, `brave://extensions`, `opera://extensions`, `vivaldi://extensions`) and toggle **Developer mode** ON.
4. **Load unpacked** — Click **Load unpacked** and select the extracted folder (then refresh your Udemy lecture tab!).

> **Firefox users:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…**, and select `manifest.json` inside the extracted folder.

## Build & Install from Source (Developers)

> **Note:** The repository root contains source code (`src/`, `popup.html`, configs). Always load the built output from **`dist/chrome/`** or **`dist/firefox/`**.

Requires **Node.js `>=20.19.0`** (CI runs Node 22) and **pnpm**.

```bash
pnpm install
pnpm run build
```

Useful scripts:

| Command | Purpose |
| --- | --- |
| `pnpm run build` | Clean `dist/`, compile the Vite popup, copy standalone files, derive `dist/firefox/manifest.json`, and run strict post-build verification on both targets. |
| `pnpm run typecheck` | Run TypeScript type-checking (`tsc --noEmit`). |
| `pnpm run test` | Run Vitest unit tests (`src/__tests__/`). |
| `pnpm run check` | Run `typecheck`, `test`, and `node --check` on `background.js`, `content.js`, and `scripts/build.mjs`. |

### Build Targets (`dist/chrome` & `dist/firefox`)

- **`dist/chrome/`** — Pure Chromium MV3 build (`manifest.source.json` copied to `manifest.json` with `minimum_chrome_version: "102"` and `background.service_worker`) plus classic IIFE `popup.html` and `assets/`.
- **`dist/firefox/`** — Derived Firefox MV3 build that copies the built popup and standalone scripts, strips `minimum_chrome_version`, replaces `background.service_worker` with `background.scripts: ["background.js"]`, and adds `browser_specific_settings.gecko` (`strict_min_version: "140.0"`, `data_collection_permissions: { required: ["none"] }`) plus `browser_specific_settings.gecko_android` (`strict_min_version: "142.0"`).

> **Important:** Always load **`dist/chrome`** (Chromium) or **`dist/firefox`** (Firefox) — never the repository root.

### Chromium Browsers (Chrome, Edge, Brave, Opera, Opera GX, Vivaldi, Arc, Ungoogled Chromium)

1. Run `pnpm install` and `pnpm run build`.
2. Open your browser's extensions page (`chrome://extensions`, `edge://extensions`, `brave://extensions`, `opera://extensions`, or `vivaldi://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select `udemy-turbo/dist/chrome`.
5. Open any Udemy lecture and click the **Udemy Turbo Speed** toolbar icon.

### Mozilla Firefox & Firefox Forks

1. Run `pnpm install` and `pnpm run build` to generate `dist/firefox/`.
2. **Temporary install (cleared on browser restart):**
   - Open `about:debugging#/runtime/this-firefox`.
   - Click **Load Temporary Add-on…** and select `dist/firefox/manifest.json`.
3. **Permanent install:**
   - Install a signed `.xpi` from Firefox Add-ons (AMO), or self-sign an unlisted `.xpi` with `web-ext sign --channel=unlisted` for personal distribution.
   - Alternatively, on **Firefox Developer Edition** or **Firefox Nightly** (or forks that allow it), you can set `xpinstall.signatures.required` to `false` in `about:config` to install unsigned packages.

## Project Structure

```text
udemy-turbo/
├── manifest.source.json      # Source Chromium MV3 manifest (compiled into dist/*/manifest.json)
├── background.js             # Standalone MV3 background worker/script (shortcuts, defaults, badge sync)
├── content.js                # Standalone Udemy player engine (speed, filters, captions, A–B loop, PiP, OSD)
├── popup.html                # Vite HTML entry for the React popup
├── src/
│   ├── main.tsx              # React 19 entry point
│   ├── App.tsx               # Root popup state, tablist navigation, debounced storage & actions
│   ├── index.css             # Tailwind v3.4 entry + 3-theme tokens & cross-browser CSS rules
│   ├── types.ts              # Shared TypeScript types and message contracts
│   ├── components/           # Header, Banners, RangeRow, SpeedTab, CaptionsTab, VideoTab
│   ├── lib/                  # constants, pure utils, cross-browser extensionApi wrapper
│   └── __tests__/
│       └── utils.test.ts     # Vitest unit tests (Node env)
├── scripts/
│   └── build.mjs             # Programmatic Vite build + dual-target packager & strict verifier
├── icons/                    # Static PNG icons (16, 32, 48, 128)
├── docs/
│   └── screenshots/          # Ready-to-fill screenshot & demo GIF folder
├── .github/workflows/
│   ├── ci.yml                # GitHub Actions CI (typecheck, test, check, build, artifacts)
│   └── release.yml           # GitHub Actions Release (tag push/dispatch -> Chrome & Firefox ZIPs)
├── package.json              # Scripts & dependencies (React 19, Vite 6, Tailwind 3.4, TS, Vitest)
├── pnpm-lock.yaml            # Locked dependency graph for reproducible builds
├── pnpm-workspace.yaml       # pnpm allowBuilds configuration (esbuild)
├── vite.config.ts            # Deterministic single-entry MV3 popup Vite config
├── tsconfig.json             # Strict TypeScript config
├── tailwind.config.js        # Tailwind CSS v3.4 config
├── postcss.config.js         # PostCSS + Autoprefixer config
├── LICENSE                   # MIT License (bundled in dist builds)
├── CHANGELOG.md              # Release history
├── PRIVACY.md                # Local-only privacy disclosure
└── SECURITY.md               # Security posture & reporting
```

> `node_modules/` and `dist/` are generated locally and are gitignored.

## Browser Tips & Troubleshooting

- **Microsoft Edge:**
  - **Shortcut conflicts:** Edge binds `Ctrl+Shift+,` to **Vertical Tabs** and `Ctrl+Shift+.` to the **Copilot sidebar** by default. Rebind **Speed down** / **Speed up** at `edge://extensions/shortcuts`.
  - **Enhance Video / Super Resolution:** Active CSS filters on `<video>` can force DOM compositing and interfere with hardware video upscaling or PiP overlays. Keep video filters at neutral defaults when you want Edge Enhance Video untouched.
  - **Chrome Web Store installs:** Enable **Allow extensions from other stores** in `edge://extensions` to install from CWS.
- **Brave:**
  - **Widevine DRM:** Widevine is disabled by default in Brave. If Udemy videos stay black or fail to play, go to `brave://settings/extensions` and enable **Widevine**.
  - **Filter flicker:** If active video filters flicker on your GPU, toggle hardware/graphics acceleration in Brave settings or reset video filters to default.
- **Opera & Opera GX:**
  - **Installation:** Load unpacked via `opera://extensions`, or install from the Chrome Web Store using Opera's *"Install Chrome Extensions"* bridge.
  - **RGX / Lucid Mode:** Opera's RGX / Lucid Mode shares the CSS `filter` pipeline with this extension's video filters. Keeping video filters at neutral defaults removes the stylesheet completely so RGX stays untouched.
  - **Video Popout / PiP:** Opera's Video Popout and native PiP windows do not carry over in-page CSS filters applied to the `<video>` element.
- **Firefox & Forks (Zen, LibreWolf, Waterfox, Floorp):**
  - **Picture-in-Picture:** Where the W3C JS PiP API is unavailable (and on Firefox for Android), the extension surfaces a hint to use Firefox's built-in video PiP button/context menu instead.
  - **Minimum version:** `dist/firefox/manifest.json` sets `strict_min_version: "140.0"` (`"142.0"` on Android) because AMO requires `data_collection_permissions`.
- **Vivaldi:**
  - **Shortcut scope:** If a keyboard shortcut does not trigger while focused outside the page, open `vivaldi://extensions` → Keyboard Shortcuts and switch the shortcut scope from **In Vivaldi** to **Global**.
- **Windows `Ctrl+Shift+0`:** Windows can intercept `Ctrl+Shift+0` for keyboard/input-language switching, which may block the **Reset speed** shortcut. Rebind it at your browser's extension shortcuts page.

## Store Publishing Notes

- **Chrome Web Store (CWS):** Zip the contents of `dist/chrome/` (with `manifest.json` at archive root).
- **Microsoft Edge Add-ons (Partner Center):** Free developer account; accepts the same MV3 zip (`dist/chrome/`). Requires a separate **300×300 px** store logo (1:1 ratio, min 128×128) in Partner Center (not declared in `manifest.json`). Remove Chrome's `key` field on initial submission if present.
- **Firefox Add-ons (AMO):** Zip the contents of `dist/firefox/` (with `manifest.json` at archive root). Includes `browser_specific_settings.gecko.data_collection_permissions: { required: ["none"] }` required for AMO submissions.
- **Firefox AMO Source Code Review:** Because the popup is compiled and bundled by Vite/React/TypeScript, select **Yes** when AMO asks if the extension uses minified/compiled code. Upload a clean source archive containing `src/`, `popup.html`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.js`, `postcss.config.js`, `manifest.source.json`, `scripts/build.mjs`, `background.js`, `content.js`, `icons/`, and `LICENSE` (excluding `node_modules/` and `dist/`), with the exact build command:
  ```bash
  pnpm install --frozen-lockfile && pnpm run build
  ```
- **Opera Add-ons:** Package the contents of `dist/chrome/` with `manifest.json` at archive root.

## Documentation & License

- [CHANGELOG.md](CHANGELOG.md) — Release history and v6.1 updates
- [PRIVACY.md](PRIVACY.md) — Local-only data disclosure
- [SECURITY.md](SECURITY.md) — Security posture & reporting
- [LICENSE](LICENSE) — MIT License
