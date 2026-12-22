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

export const LEGACY_PRESETS_KEY = 'udemy_turbo_presets_v3';
export const LEGACY_CAPTIONS_KEY = 'udemy_turbo_captions_v1';

export const DEFAULT_PRESETS: readonly number[] = [1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 3.0];

export const DEFAULT_CAPTIONS: CaptionOptions = {
  size: 22,
  offset: 0,
  color: '#ffffff',
  bg: 'solid',
  opacity: 92,
  font: 'sans',
  bold: false,
};

export const DEFAULT_VIDEO_FILTER: VideoFilterOptions = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  invert: false,
  grayscale: false,
};

export const VALID_BGS: readonly CaptionBg[] = ['solid', 'pill', 'light', 'shadow', 'none'];
export const VALID_FONTS: readonly CaptionFont[] = ['sans', 'readable', 'mono', 'serif'];

export const THEME_ORDER: readonly Theme[] = ['dark', 'light', 'hc'];

export const THEME_LABELS: Record<Theme, string> = {
  dark: 'Dark',
  light: 'Light',
  hc: 'High Contrast',
};

export const TAB_ORDER: readonly TabId[] = ['speed', 'captions', 'video'];

export const CAPTION_PRESETS: Record<
  CaptionPresetKey,
  Pick<CaptionOptions, 'color' | 'bg' | 'opacity' | 'bold'>
> = {
  solid: { color: '#ffffff', bg: 'solid', opacity: 92, bold: false },
  'yellow-hc': { color: '#fde047', bg: 'solid', opacity: 100, bold: true },
  'soft-pill': { color: '#ffffff', bg: 'pill', opacity: 62, bold: false },
  paper: { color: '#000000', bg: 'light', opacity: 92, bold: false },
};

export const VIDEO_FILTER_PRESETS: Record<VideoFilterPresetKey, VideoFilterOptions> = {
  normal: { brightness: 100, contrast: 100, saturate: 100, sepia: 0, invert: false, grayscale: false },
  brighter: { brightness: 124, contrast: 106, saturate: 105, sepia: 0, invert: false, grayscale: false },
  hc: { brightness: 105, contrast: 135, saturate: 112, sepia: 0, invert: false, grayscale: false },
  warm: { brightness: 86, contrast: 104, saturate: 85, sepia: 42, invert: false, grayscale: false },
  'dark-slides': { brightness: 94, contrast: 108, saturate: 90, sepia: 0, invert: true, grayscale: false },
};

export const FONT_STACKS: Record<CaptionFont, string> = {
  sans: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
  readable: '"Atkinson Hyperlegible", Verdana, Tahoma, "Segoe UI", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  serif: 'Georgia, Cambria, "Times New Roman", serif',
};

export type ColorSwatch = {
  color: string;
  label: string;
  darkCheck: boolean;
};

export const COLOR_SWATCHES: readonly ColorSwatch[] = [
  { color: '#ffffff', label: 'White', darkCheck: true },
  { color: '#000000', label: 'Black', darkCheck: false },
  { color: '#f87171', label: 'Soft Red', darkCheck: true },
  { color: '#fde047', label: 'Yellow', darkCheck: true },
  { color: '#67e8f9', label: 'Cyan', darkCheck: true },
  { color: '#c4b5fd', label: 'Soft Violet', darkCheck: true },
];

export type StepOption = {
  delta: number;
  label: string;
  aria: string;
  isReset?: boolean;
};

export const STEP_OPTIONS: readonly StepOption[] = [
  { delta: -0.25, label: '-0.25', aria: 'Decrease speed by 0.25x' },
  { delta: -0.05, label: '-0.05', aria: 'Decrease speed by 0.05x' },
  { delta: 0, label: '1.00x', aria: 'Reset speed to 1.00x', isReset: true },
  { delta: 0.05, label: '+0.05', aria: 'Increase speed by 0.05x' },
  { delta: 0.25, label: '+0.25', aria: 'Increase speed by 0.25x' },
];

export const SKIP_OPTIONS: readonly number[] = [-30, -10, -5, 5, 10, 30];

export const SHORTCUT_ORDER: readonly { name: string; label: string }[] = [
  { name: 'speed-down', label: 'slower' },
  { name: 'speed-up', label: 'faster' },
  { name: 'speed-reset', label: 'reset' },
  { name: 'toggle-pip', label: 'PiP' },
  { name: 'toggle-video-contrast', label: 'contrast' },
];

export const SHORTCUT_KEY_DISPLAY: Record<string, string> = {
  Comma: ',',
  Period: '.',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'Space',
  Plus: '+',
  Command: '⌘',
  MacCtrl: 'Ctrl',
};
