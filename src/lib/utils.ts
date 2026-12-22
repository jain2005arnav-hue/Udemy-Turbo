import type { CSSProperties } from 'react';
import type {
  CaptionBg,
  CaptionFont,
  CaptionOptions,
  CaptionPresetKey,
  TabId,
  Theme,
  VideoFilterOptions,
  VideoFilterPresetKey,
} from '../types.ts';
import {
  CAPTION_PRESETS,
  DEFAULT_CAPTIONS,
  DEFAULT_PRESETS,
  DEFAULT_VIDEO_FILTER,
  FONT_STACKS,
  SHORTCUT_KEY_DISPLAY,
  TAB_ORDER,
  THEME_ORDER,
  VALID_BGS,
  VALID_FONTS,
  VIDEO_FILTER_PRESETS,
} from './constants.ts';

export function clamp(val: number, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function roundSpeed(val: number): number {
  return Math.round(val * 100) / 100;
}

export function normalizeSpeed(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0.25 || num > 4.0) return null;
  const rounded = roundSpeed(num);
  return rounded === 1.0 ? null : rounded;
}

export function normalizePresets(list: unknown): number[] {
  if (!Array.isArray(list)) return [...DEFAULT_PRESETS];
  const cleaned = list
    .map((v) => roundSpeed(Number(v)))
    .filter((v) => Number.isFinite(v) && v >= 0.25 && v <= 4.0);
  return [...new Set(cleaned)].sort((a, b) => a - b);
}

export function normalizeCaptions(raw: unknown): CaptionOptions {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawColor = src.color;
  const color =
    typeof rawColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawColor)
      ? rawColor.toLowerCase()
      : DEFAULT_CAPTIONS.color;
  const bg = VALID_BGS.includes(src.bg as CaptionBg) ? (src.bg as CaptionBg) : DEFAULT_CAPTIONS.bg;
  const font = VALID_FONTS.includes(src.font as CaptionFont)
    ? (src.font as CaptionFont)
    : DEFAULT_CAPTIONS.font;

  return {
    size: Math.round(clamp(src.size as number, 12, 40, DEFAULT_CAPTIONS.size)),
    offset: Math.round(clamp(src.offset as number, 0, 160, DEFAULT_CAPTIONS.offset)),
    color,
    bg,
    opacity: Math.round(clamp(src.opacity as number, 0, 100, DEFAULT_CAPTIONS.opacity)),
    font,
    bold: Boolean(src.bold),
  };
}

export function normalizeVideoFilter(raw: unknown): VideoFilterOptions {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    brightness: Math.round(clamp(src.brightness as number, 50, 180, DEFAULT_VIDEO_FILTER.brightness)),
    contrast: Math.round(clamp(src.contrast as number, 50, 200, DEFAULT_VIDEO_FILTER.contrast)),
    saturate: Math.round(clamp(src.saturate as number, 0, 200, DEFAULT_VIDEO_FILTER.saturate)),
    sepia: Math.round(clamp(src.sepia as number, 0, 80, DEFAULT_VIDEO_FILTER.sepia)),
    invert: Boolean(src.invert),
    grayscale: Boolean(src.grayscale),
  };
}

export function normalizeTheme(raw: unknown): Theme {
  return THEME_ORDER.includes(raw as Theme) ? (raw as Theme) : 'dark';
}

export function normalizeTab(raw: unknown): TabId {
  return TAB_ORDER.includes(raw as TabId) ? (raw as TabId) : 'speed';
}

export function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function isUdemyUrl(rawUrl: unknown): boolean {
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

export function formatTime(seconds: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatShortcutParts(shortcut: string): string[] {
  const trimmed = shortcut.trim();
  if (!trimmed) return [];
  if (!trimmed.includes('+')) return [SHORTCUT_KEY_DISPLAY[trimmed] || trimmed];
  const hasTrailingPlus = trimmed.endsWith('++') || trimmed.endsWith('+');
  const parts = trimmed
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => SHORTCUT_KEY_DISPLAY[part] || part);
  if (hasTrailingPlus) parts.push('+');
  return parts;
}

export function sliderProgress(value: number, min: number, max: number): string {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const clamped = Math.min(100, Math.max(0, Number.isFinite(pct) ? pct : 0));
  return `${clamped.toFixed(1)}%`;
}

export function isCaptionPresetActive(opts: CaptionOptions, key: CaptionPresetKey): boolean {
  const p = CAPTION_PRESETS[key];
  return (
    Boolean(p) &&
    opts.color === p.color &&
    opts.bg === p.bg &&
    opts.opacity === p.opacity &&
    opts.bold === p.bold
  );
}

export function isVideoFilterPresetActive(
  opts: VideoFilterOptions,
  key: VideoFilterPresetKey,
): boolean {
  const p = VIDEO_FILTER_PRESETS[key];
  return (
    Boolean(p) &&
    opts.brightness === p.brightness &&
    opts.contrast === p.contrast &&
    opts.saturate === p.saturate &&
    opts.sepia === p.sepia &&
    opts.invert === p.invert &&
    opts.grayscale === p.grayscale
  );
}

export function buildCaptionPreviewStyle(opts: CaptionOptions, enabled: boolean): CSSProperties {
  const alphaNum = clamp(opts.opacity, 0, 100, 92) / 100;
  const alpha = alphaNum.toFixed(2);

  // Scale font smoothly for compact preview box
  const previewSize = Math.round(clamp(opts.size * 0.56, 10, 20, 13));
  const liftPreview = Math.min(20, Math.round(opts.offset / 8));

  const base: CSSProperties = {
    fontSize: `${previewSize}px`,
    fontFamily: FONT_STACKS[opts.font] || FONT_STACKS.sans,
    fontWeight: opts.bold ? 700 : 400,
    color: opts.color,
    transform: `translateY(-${liftPreview}px)`,
    opacity: enabled ? 1 : 0.35,
  };

  if (opts.bg === 'solid') {
    return {
      ...base,
      background: `rgba(10, 11, 15, ${alpha})`,
      borderRadius: '4px',
      padding: '2px 8px',
      textShadow:
        alphaNum < 0.45 ? '0 2px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 1)' : 'none',
    };
  }

  if (opts.bg === 'pill') {
    return {
      ...base,
      background: `rgba(14, 15, 19, ${alpha})`,
      borderRadius: '999px',
      padding: '2px 10px',
      textShadow: '0 1px 3px rgba(0, 0, 0, 0.85)',
    };
  }

  if (opts.bg === 'light') {
    return {
      ...base,
      background: `rgba(255, 255, 255, ${alpha})`,
      borderRadius: '4px',
      padding: '2px 8px',
      textShadow: 'none',
    };
  }

  if (opts.bg === 'shadow') {
    return {
      ...base,
      background: 'transparent',
      borderRadius: '0',
      padding: '0',
      textShadow: '0 2px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 1)',
    };
  }

  return {
    ...base,
    background: 'transparent',
    borderRadius: '0',
    padding: '0',
    textShadow: 'none',
  };
}

export function getNextTheme(current: Theme): Theme {
  const idx = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
}
