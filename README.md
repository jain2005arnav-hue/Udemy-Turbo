<p align="center">
  <img src="icons/icon-128.png" width="76" height="76" alt="Udemy Turbo Speed icon" />
</p>

<h1 align="center">Udemy Turbo Speed v4.1</h1>

<p align="center">
  A lightweight, privacy-first Chromium (Manifest V3) extension for faster, clearer, more accessible Udemy playback on Chrome, Brave, Opera, and Opera GX — with custom speeds, skip &amp; A–B loop, PiP, caption contrast, video color/contrast filters, and three popup themes.
</p>

<p align="center">
  <strong>Manifest V3</strong> &middot;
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
  - Toggle native Picture-in-Picture on Udemy videos from the popup or via a custom shortcut.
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

Requires Chromium **102+** (`minimum_chrome_version: "102"`).

| Browser | Extensions Page | Keyboard Shortcuts Page |
| --- | --- | --- |
| **Google Chrome** | `chrome://extensions` | `chrome://extensions/shortcuts` |
| **Brave** | `brave://extensions` | `brave://extensions/shortcuts` |
| **Opera** | `opera://extensions` | `opera://extensions/shortcuts` |
| **Opera GX** | `opera://extensions` | `opera://extensions/shortcuts` |

## Keyboard Shortcuts

Default shortcuts (customizable at `*/extensions/shortcuts`, e.g. `chrome://extensions/shortcuts`, `brave://extensions/shortcuts`, or `opera://extensions/shortcuts`):

| Command | Default Shortcut | Action |
| --- | --- | --- |
| `speed-down` | `Ctrl+Shift+,` | Decrease video speed by `0.25x` |
| `speed-up` | `Ctrl+Shift+.` | Increase video speed by `0.25x` |
| `speed-reset` | `Ctrl+Shift+0` | Reset video speed to `1.00x` |
| `toggle-pip` | Unbound (optional) | Toggle Picture-in-Picture on Udemy video |
| `toggle-video-contrast` | Unbound (optional) | Toggle High Contrast video filter preset |

## Privacy & Permissions

- **Local storage only:** All settings and presets stay in `chrome.storage.local` on your device. No analytics, tracking, or external network requests. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).
- **Udemy-only scope:** Content scripts and host permissions are restricted strictly to `*://*.udemy.com/*`.

| Permission | Why It's Needed |
| --- | --- |
| `storage` | Persist speed presets, theme, caption styles, and video filters locally. |
| `activeTab` | Interact with the active Udemy lecture tab when using the popup or shortcuts. |
| `scripting` | Fallback injection into already-open Udemy tabs right after install or update. |

## Project Structure

```text
udemy-turbo/
├── manifest.json     # MV3 manifest (permissions, commands, icons, content script)
├── background.js     # Stateless service worker (shortcuts, defaults, badge sync)
├── content.js        # Udemy player engine (speed, filters, captions, A–B loop, PiP, OSD)
├── popup.html        # Accessible 3-tab popup markup
├── popup.css         # Dark, Light, and High Contrast themes (WCAG AA/AAA)
├── popup.js          # Popup state, live preview, debounced storage, legacy migration
└── icons/            # Static PNG icons (16, 32, 48, 128)
```

## Install (Unpacked)

1. Download or clone this repository.
2. Open your browser's extensions page (`chrome://extensions`, `brave://extensions`, or `opera://extensions`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `udemy-turbo` folder.
5. Open any Udemy lecture and click the **Udemy Turbo Speed** toolbar icon.

## Browser Tips & Troubleshooting

- **Brave:**
  - **Widevine DRM:** Widevine is disabled by default in Brave. If Udemy videos stay black or fail to play, go to `brave://settings/extensions` and enable **Widevine**.
  - **Filter flicker:** If active video filters flicker on your GPU, toggle hardware/graphics acceleration in Brave settings or reset video filters to default.
- **Opera & Opera GX:**
  - **Installation:** Load unpacked via `opera://extensions`, or install from the Chrome Web Store using Opera's *"Install Chrome Extensions"* bridge.
  - **RGX / Lucid Mode:** Opera's RGX / Lucid Mode shares the CSS `filter` pipeline with this extension's video filters. Keeping video filters at neutral defaults removes the stylesheet completely so RGX stays untouched.
  - **Video Popout / PiP:** Opera's Video Popout and native PiP windows do not carry over in-page CSS filters applied to the `<video>` element.
- **Windows `Ctrl+Shift+0`:** Windows can intercept `Ctrl+Shift+0` for keyboard/input-language switching, which may block the **Reset speed** shortcut. Rebind it at `*/extensions/shortcuts` (e.g. `chrome://extensions/shortcuts`, `brave://extensions/shortcuts`, or `opera://extensions/shortcuts`).

## Documentation & License

- [CHANGELOG.md](CHANGELOG.md) — Release history and v4.1 updates
- [PRIVACY.md](PRIVACY.md) — Local-only data disclosure
- [SECURITY.md](SECURITY.md) — Security posture & reporting
- [LICENSE](LICENSE) — MIT License
