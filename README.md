<p align="center">
  <img src="icons/icon-128.png" width="76" height="76" alt="Udemy Turbo Speed icon" />
</p>

<h1 align="center">Udemy Turbo Speed v5.0</h1>

<p align="center">
  A lightweight, privacy-first Manifest V3 extension for Chromium &amp; Firefox that brings faster, clearer, more accessible Udemy playback — with custom speeds, skip &amp; A–B loop, PiP, caption contrast, video color/contrast filters, and three popup themes.
</p>

<p align="center">
  <strong>Manifest V3 (Chromium &amp; Firefox)</strong> &middot;
  <strong>Zero Telemetry</strong> &middot;
  <strong>Udemy-Only Scope</strong> &middot;
  <a href="LICENSE"><strong>MIT License</strong></a>
</p>

## About

Udemy's built-in player caps speed at `2.0x` and offers limited caption and visual controls. **Udemy Turbo Speed** gives you precision speed presets up to `4.00x`, keeps your chosen speed across lecture changes, lets you brighten or boost video contrast (or invert bright slides for dark mode), upgrades caption readability, and adds quick study tools like A–B looping and Picture-in-Picture — all stored locally on your device.

## Features

- **Speed Controls & Fightback**
  - Customizable speed presets (default: `1.25x`, `1.5x`, `1.75x`, `2.0x`, `2.25x`, `2.5x`, `3.0x`) and fine control from `0.25x` to `4.00x`.
  - Automatically re-applies your chosen playback rate if Udemy resets it on play, metadata load, or lecture change.
  - Fullscreen-safe on-screen display (OSD) pill and toolbar badge showing your active speed.
- **Skip & A–B Loop**
  - Quick seek/skip forward and backward directly from the popup.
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
  - Switch between three popup themes: **Dark**, **Light**, and **High Contrast**.

## Supported Browsers

Requires Chromium **102+** (`minimum_chrome_version: "102"`) or Firefox **140+** (`strict_min_version: "140.0"`, Android **142.0**).

| Browser | Extensions Page | Keyboard Shortcuts Page | Package / Notes |
| --- | --- | --- | --- |
| **Google Chrome** | `chrome://extensions` | `chrome://extensions/shortcuts` | Direct (root or `dist/chrome`) |
| **Microsoft Edge** | `edge://extensions` | `edge://extensions/shortcuts` | Direct (root or `dist/chrome`) |
| **Brave** | `brave://extensions` | `brave://extensions/shortcuts` | Direct (root or `dist/chrome`) |
| **Opera** | `opera://extensions` | `opera://extensions/shortcuts` | Direct (root or `dist/chrome`) |
| **Opera GX** | `opera://extensions` | `opera://extensions/shortcuts` | Direct (root or `dist/chrome`) |
| **Vivaldi** | `vivaldi://extensions` | `vivaldi://extensions` → Keyboard Shortcuts | Direct (root or `dist/chrome`) |
| **Arc** | `chrome://extensions` | `chrome://extensions/shortcuts` | Direct (root or `dist/chrome`) |
| **Mozilla Firefox** | `about:debugging#/runtime/this-firefox` | `about:addons` → gear → Manage Extension Shortcuts | `dist/firefox` (140+) |
| **Firefox Forks** (Zen Browser, LibreWolf, Waterfox, Floorp) | `about:debugging#/runtime/this-firefox` | `about:addons` → gear → Manage Extension Shortcuts | `dist/firefox` |
| **Ungoogled Chromium** | `chrome://extensions` | `chrome://extensions/shortcuts` | Load unpacked |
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

## Build Targets (`dist/chrome` & `dist/firefox`)

Run the zero-dependency Node build script from the repository root (or any directory):

```bash
node scripts/build.mjs
```

This generates two clean, ready-to-load/package outputs in `dist/` (gitignored):

- **`dist/chrome/`** — Pure Chromium MV3 build (`manifest.json` copied verbatim with `minimum_chrome_version: "102"` and `background.service_worker`). The **repository root** also remains directly loadable unpacked in Chromium browsers.
- **`dist/firefox/`** — Derived Firefox MV3 build that strips `minimum_chrome_version`, replaces `background.service_worker` with `background.scripts: ["background.js"]`, and adds `browser_specific_settings.gecko` (`strict_min_version: "140.0"`, `data_collection_permissions: { required: ["none"] }`) plus `browser_specific_settings.gecko_android` (`strict_min_version: "142.0"`).

## Project Structure

```text
udemy-turbo/
├── manifest.json       # Root Chromium MV3 manifest (permissions, commands, icons, content script)
├── background.js       # Stateless background worker/script (shortcuts, defaults, badge sync)
├── content.js          # Udemy player engine (speed, filters, captions, A–B loop, PiP, OSD)
├── popup.html          # Accessible 3-tab popup markup
├── popup.css           # Dark, Light, and High Contrast themes (WCAG AA/AAA, WebKit & Firefox)
├── popup.js            # Popup state, live preview, debounced storage, legacy migration
├── scripts/
│   └── build.mjs       # Zero-dependency builder for dist/chrome/ and dist/firefox/
├── icons/              # Static PNG icons (16, 32, 48, 128)
├── LICENSE             # MIT License (bundled in dist builds)
├── CHANGELOG.md        # Release history
├── PRIVACY.md          # Local-only privacy disclosure
└── SECURITY.md         # Security posture & reporting
```

> `dist/` is generated locally by `node scripts/build.mjs` and is gitignored.

## Install (Custom / Unpacked)

### Chromium Browsers (Chrome, Edge, Brave, Opera, Opera GX, Vivaldi, Arc)

1. Download or clone this repository (optionally run `node scripts/build.mjs` to produce `dist/chrome/`).
2. Open your browser's extensions page (`chrome://extensions`, `edge://extensions`, `brave://extensions`, `opera://extensions`, or `vivaldi://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the `udemy-turbo` folder (or `udemy-turbo/dist/chrome`).
5. Open any Udemy lecture and click the **Udemy Turbo Speed** toolbar icon.

### Mozilla Firefox & Firefox Forks

1. Run `node scripts/build.mjs` to generate `dist/firefox/`.
2. **Temporary install (cleared on browser restart):**
   - Open `about:debugging#/runtime/this-firefox`.
   - Click **Load Temporary Add-on…** and select `dist/firefox/manifest.json`.
3. **Permanent install:**
   - Install a signed `.xpi` from Firefox Add-ons (AMO), or self-sign an unlisted `.xpi` with `web-ext sign --channel=unlisted` for personal distribution.
   - Alternatively, on **Firefox Developer Edition** or **Firefox Nightly** (or forks that allow it), you can set `xpinstall.signatures.required` to `false` in `about:config` to install unsigned packages.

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
- **Opera Add-ons:** Package the contents of `dist/chrome/` with `manifest.json` at archive root.

## Documentation & License

- [CHANGELOG.md](CHANGELOG.md) — Release history and v5.0 updates
- [PRIVACY.md](PRIVACY.md) — Local-only data disclosure
- [SECURITY.md](SECURITY.md) — Security posture & reporting
- [LICENSE](LICENSE) — MIT License
