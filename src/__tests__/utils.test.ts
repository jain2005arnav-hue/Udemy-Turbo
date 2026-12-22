import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CAPTIONS,
  DEFAULT_PRESETS,
  DEFAULT_VIDEO_FILTER,
  FONT_STACKS,
} from '../lib/constants';
import {
  buildCaptionPreviewStyle,
  clamp,
  formatShortcutParts,
  formatTime,
  getNextTheme,
  isCaptionPresetActive,
  isUdemyUrl,
  isVideoFilterPresetActive,
  normalizeCaptions,
  normalizePresets,
  normalizeSpeed,
  normalizeVideoFilter,
  roundSpeed,
  sliderProgress,
} from '../lib/utils';

describe('clamp', () => {
  it('returns the value when within bounds', () => {
    expect(clamp(1.5, 0.25, 4, 1)).toBe(1.5);
  });

  it('clamps below min and above max', () => {
    expect(clamp(-5, 0, 10, 3)).toBe(0);
    expect(clamp(25, 0, 10, 3)).toBe(10);
  });

  it('returns fallback for non-finite values', () => {
    expect(clamp(Number.NaN, 0, 10, 4)).toBe(4);
    expect(clamp(Number.POSITIVE_INFINITY, 0, 10, 4)).toBe(4);
    expect(clamp('abc' as unknown as number, 0, 10, 4)).toBe(4);
  });
});

describe('roundSpeed', () => {
  it('rounds to 2 decimal places', () => {
    expect(roundSpeed(1.234)).toBe(1.23);
    expect(roundSpeed(1.235)).toBe(1.24);
    expect(roundSpeed(2)).toBe(2);
    expect(roundSpeed(1.1 + 0.2)).toBe(1.3);
  });
});

describe('normalizeSpeed', () => {
  it('returns rounded speed for valid non-1.0 values', () => {
    expect(normalizeSpeed(1.5)).toBe(1.5);
    expect(normalizeSpeed(2.346)).toBe(2.35);
    expect(normalizeSpeed(0.25)).toBe(0.25);
    expect(normalizeSpeed(4)).toBe(4);
  });

  it('returns null for out-of-range finite values', () => {
    expect(normalizeSpeed(0.1)).toBeNull();
    expect(normalizeSpeed(10)).toBeNull();
  });

  it('returns null for 1.0 or values rounding to 1.0', () => {
    expect(normalizeSpeed(1)).toBeNull();
    expect(normalizeSpeed(1.0)).toBeNull();
    expect(normalizeSpeed(1.001)).toBeNull();
  });

  it('returns null for NaN, null, undefined, or non-numeric strings', () => {
    expect(normalizeSpeed(Number.NaN)).toBeNull();
    expect(normalizeSpeed(null)).toBeNull();
    expect(normalizeSpeed(undefined)).toBeNull();
    expect(normalizeSpeed('fast')).toBeNull();
  });
});

describe('normalizePresets', () => {
  it('dedupes, rounds, sorts ascending, and drops out-of-range entries', () => {
    expect(normalizePresets([3, 1.5, 1.504, 0.1, 4.5, 1.25, 2, Number.NaN])).toEqual([
      1.25,
      1.5,
      2,
      3,
    ]);
  });

  it('allows an empty array', () => {
    expect(normalizePresets([])).toEqual([]);
  });

  it('falls back to DEFAULT_PRESETS for non-array inputs', () => {
    expect(normalizePresets(null)).toEqual(DEFAULT_PRESETS);
    expect(normalizePresets('1.5,2.0')).toEqual(DEFAULT_PRESETS);
    expect(normalizePresets({})).toEqual(DEFAULT_PRESETS);
  });
});

describe('normalizeCaptions', () => {
  it('returns defaults for invalid or empty input', () => {
    expect(normalizeCaptions(null)).toEqual(DEFAULT_CAPTIONS);
    expect(normalizeCaptions(undefined)).toEqual(DEFAULT_CAPTIONS);
    expect(normalizeCaptions({})).toEqual(DEFAULT_CAPTIONS);
  });

  it('clamps numeric bounds, lowercases valid hex color, and coerces bold', () => {
    expect(
      normalizeCaptions({
        size: 99,
        offset: -10,
        opacity: 150,
        color: '#FDE047',
        bg: 'pill',
        font: 'mono',
        bold: 1,
      })
    ).toEqual({
      size: 40,
      offset: 0,
      opacity: 100,
      color: '#fde047',
      bg: 'pill',
      font: 'mono',
      bold: true,
    });
  });

  it('rejects invalid hex colors and unknown enums', () => {
    expect(
      normalizeCaptions({
        size: 5,
        offset: 500,
        opacity: -20,
        color: 'red',
        bg: 'neon',
        font: 'comic',
        bold: 0,
      })
    ).toEqual({
      size: 12,
      offset: 160,
      opacity: 0,
      color: DEFAULT_CAPTIONS.color,
      bg: DEFAULT_CAPTIONS.bg,
      font: DEFAULT_CAPTIONS.font,
      bold: false,
    });
  });
});

describe('normalizeVideoFilter', () => {
  it('returns defaults for invalid or empty input', () => {
    expect(normalizeVideoFilter(null)).toEqual(DEFAULT_VIDEO_FILTER);
    expect(normalizeVideoFilter({})).toEqual(DEFAULT_VIDEO_FILTER);
  });

  it('clamps numeric bounds and coerces booleans', () => {
    expect(
      normalizeVideoFilter({
        brightness: 10,
        contrast: 300,
        saturate: -5,
        sepia: 120,
        invert: 1,
        grayscale: 'yes',
      })
    ).toEqual({
      brightness: 50,
      contrast: 200,
      saturate: 0,
      sepia: 80,
      invert: true,
      grayscale: true,
    });
  });

  it('rounds numeric values and keeps valid booleans false', () => {
    expect(
      normalizeVideoFilter({
        brightness: 124.4,
        contrast: 105.6,
        saturate: 100,
        sepia: 22,
        invert: false,
        grayscale: 0,
      })
    ).toEqual({
      brightness: 124,
      contrast: 106,
      saturate: 100,
      sepia: 22,
      invert: false,
      grayscale: false,
    });
  });
});

describe('isUdemyUrl', () => {
  it('accepts apex and subdomain http/https Udemy URLs', () => {
    expect(isUdemyUrl('https://udemy.com/')).toBe(true);
    expect(isUdemyUrl('https://www.udemy.com/course/react/learn/lecture/123')).toBe(true);
    expect(isUdemyUrl('http://company.udemy.com/course/ts/')).toBe(true);
    expect(isUdemyUrl('https://WWW.UDEMY.COM/')).toBe(true);
  });

  it('rejects spoofed hosts, query params, unsupported schemes, and empty inputs', () => {
    expect(isUdemyUrl('https://notudemy.com/course/1')).toBe(false);
    expect(isUdemyUrl('https://evil.com/?next=https://www.udemy.com')).toBe(false);
    expect(isUdemyUrl('https://udemy.com.evil.com/')).toBe(false);
    expect(isUdemyUrl('javascript:alert(1)')).toBe(false);
    expect(isUdemyUrl('file:///udemy.com/index.html')).toBe(false);
    expect(isUdemyUrl('chrome://extensions')).toBe(false);
    expect(isUdemyUrl('')).toBe(false);
    expect(isUdemyUrl(null)).toBe(false);
  });
});

describe('formatTime', () => {
  it('formats 0, seconds/minutes, and hours cleanly', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(3661)).toBe('1:01:01');
  });

  it('returns em dash for negative or NaN values', () => {
    expect(formatTime(-1)).toBe('—');
    expect(formatTime(Number.NaN)).toBe('—');
  });
});

describe('formatShortcutParts', () => {
  it('maps command tokens and punctuation', () => {
    expect(formatShortcutParts('Ctrl+Shift+Comma')).toEqual(['Ctrl', 'Shift', ',']);
    expect(formatShortcutParts('Ctrl+Shift+Period')).toEqual(['Ctrl', 'Shift', '.']);
    expect(formatShortcutParts('Ctrl+Shift++')).toEqual(['Ctrl', 'Shift', '+']);
    expect(formatShortcutParts('Command+Shift+K')).toEqual(['⌘', 'Shift', 'K']);
    expect(formatShortcutParts('MacCtrl+0')).toEqual(['Ctrl', '0']);
  });

  it('returns single token unchanged when no + delimiter exists', () => {
    expect(formatShortcutParts('F9')).toEqual(['F9']);
  });
});

describe('sliderProgress', () => {
  it('computes percentage at min, midpoint, max, and out-of-bounds', () => {
    expect(sliderProgress(0, 0, 100)).toBe('0.0%');
    expect(sliderProgress(50, 0, 100)).toBe('50.0%');
    expect(sliderProgress(100, 0, 100)).toBe('100.0%');
    expect(sliderProgress(-20, 0, 100)).toBe('0.0%');
    expect(sliderProgress(180, 0, 100)).toBe('100.0%');
  });
});

describe('isCaptionPresetActive', () => {
  it('matches active presets regardless of size, offset, or font', () => {
    expect(
      isCaptionPresetActive(
        { ...DEFAULT_CAPTIONS, size: 32, offset: 40, font: 'serif', color: '#fde047', bg: 'solid', opacity: 100, bold: true },
        'yellow-hc'
      )
    ).toBe(true);
    expect(isCaptionPresetActive(DEFAULT_CAPTIONS, 'solid')).toBe(true);
  });

  it('returns false when any preset property differs', () => {
    expect(isCaptionPresetActive({ ...DEFAULT_CAPTIONS, bold: true }, 'solid')).toBe(false);
    expect(isCaptionPresetActive(DEFAULT_CAPTIONS, 'paper')).toBe(false);
  });
});

describe('isVideoFilterPresetActive', () => {
  it('matches exact video filter presets and rejects mismatches', () => {
    expect(isVideoFilterPresetActive(DEFAULT_VIDEO_FILTER, 'normal')).toBe(true);
    expect(
      isVideoFilterPresetActive(
        { brightness: 94, contrast: 108, saturate: 90, sepia: 0, invert: true, grayscale: false },
        'dark-slides'
      )
    ).toBe(true);
    expect(
      isVideoFilterPresetActive({ ...DEFAULT_VIDEO_FILTER, grayscale: true }, 'normal')
    ).toBe(false);
    expect(isVideoFilterPresetActive(DEFAULT_VIDEO_FILTER, 'hc')).toBe(false);
  });
});

describe('buildCaptionPreviewStyle', () => {
  it('returns valid scaled preview styles for solid (normal and low-alpha shadow)', () => {
    const normal = buildCaptionPreviewStyle(DEFAULT_CAPTIONS, true);
    expect(normal.fontSize).toBe('12px');
    expect(normal.fontFamily).toBe(FONT_STACKS.sans);
    expect(normal.fontWeight).toBe(400);
    expect(normal.background).toBe('rgba(10, 11, 15, 0.92)');
    expect(normal.textShadow).toBe('none');

    const lowAlpha = buildCaptionPreviewStyle({ ...DEFAULT_CAPTIONS, opacity: 30 }, true);
    expect(lowAlpha.background).toBe('rgba(10, 11, 15, 0.30)');
    expect(lowAlpha.textShadow).toContain('rgba(0, 0, 0, 0.95)');
  });

  it('handles light, pill, shadow, and none backdrop modes', () => {
    const light = buildCaptionPreviewStyle({ ...DEFAULT_CAPTIONS, bg: 'light', opacity: 80, bold: true }, true);
    expect(light.background).toBe('rgba(255, 255, 255, 0.80)');
    expect(light.fontWeight).toBe(700);
    expect(light.textShadow).toBe('none');

    const pill = buildCaptionPreviewStyle({ ...DEFAULT_CAPTIONS, bg: 'pill', opacity: 60 }, true);
    expect(pill.background).toBe('rgba(14, 15, 19, 0.60)');
    expect(pill.borderRadius).toBe('999px');

    const shadow = buildCaptionPreviewStyle({ ...DEFAULT_CAPTIONS, bg: 'shadow' }, true);
    expect(shadow.background).toBe('transparent');
    expect(shadow.textShadow).toContain('rgba(0, 0, 0, 0.95)');

    const none = buildCaptionPreviewStyle({ ...DEFAULT_CAPTIONS, bg: 'none' }, true);
    expect(none.background).toBe('transparent');
    expect(none.textShadow).toBe('none');
  });

  it('clamps lift offset preview and handles disabled state safely', () => {
    const lifted = buildCaptionPreviewStyle({ ...DEFAULT_CAPTIONS, offset: 400 }, true);
    expect(lifted.transform).toBe('translateY(-20px)');

    const disabled = buildCaptionPreviewStyle(DEFAULT_CAPTIONS, false);
    expect(disabled).toBeDefined();
    expect(disabled.color).toBe(DEFAULT_CAPTIONS.color);
  });
});

describe('getNextTheme', () => {
  it('cycles dark -> light -> hc -> dark', () => {
    expect(getNextTheme('dark')).toBe('light');
    expect(getNextTheme('light')).toBe('hc');
    expect(getNextTheme('hc')).toBe('dark');
  });
});
