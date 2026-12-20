# Udemy Turbo Speed v4.0

A lightweight Chrome (Manifest V3) extension for focused, accessible Udemy video playback.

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
  - Choose backdrop presets (`Solid`, `Pill`, `Light`, `Shadow`, `None`), opacity, text color, font (`Sans`, `Readable`, `Mono`, `Serif`), bold weight, font size, and vertical lift offset.
- **Video Color & Contrast Filters**
  - Adjust brightness, contrast, saturation, sepia, grayscale, and invert (great for dark-slides mode or high-contrast viewing).
  - Filters apply **only** to the `<video>` element so HTML captions and player controls stay crisp and unaffected.
  - Removing all adjustments removes the stylesheet entirely to preserve hardware video decoding performance.
- **Popup Themes**
  - Switch between three popup themes: **Dark**, **Light**, and **High Contrast**.

## Keyboard Shortcuts

Default shortcuts (customizable at `chrome://extensions/shortcuts`):

| Command | Default Shortcut | Action |
| --- | --- | --- |
| `speed-down` | `Ctrl+Shift+,` | Decrease video speed by `0.25x` |
| `speed-up` | `Ctrl+Shift+.` | Increase video speed by `0.25x` |
| `speed-reset` | `Ctrl+Shift+0` | Reset video speed to `1.00x` |
| `toggle-pip` | Unbound (optional) | Toggle Picture-in-Picture on Udemy video |
| `toggle-video-contrast` | Unbound (optional) | Toggle High Contrast video filter preset |

## Privacy & Permissions

- **Local storage only**: All settings and presets are stored in `chrome.storage.local` on your device. No analytics, tracking, or external network requests.
- **Udemy-only scope**: Content scripts and host permissions are restricted strictly to `*://*.udemy.com/*`.
- **Minimal permissions**: `storage` (save preferences), `activeTab` (interact with the active Udemy tab), and `scripting` (fallback injection on already-open tabs after install/update).

## Install (Unpacked)

1. Download or clone this repository.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `udemy-turbo` folder.
5. Open any Udemy lecture and click the **Udemy Turbo Speed** toolbar icon.
