export type Theme = 'dark' | 'light' | 'hc';

export type TabId = 'speed' | 'captions' | 'video';

export type CaptionBg = 'solid' | 'pill' | 'light' | 'shadow' | 'none';

export type CaptionFont = 'sans' | 'readable' | 'mono' | 'serif';

export type CaptionOptions = {
  size: number;
  offset: number;
  color: string;
  bg: CaptionBg;
  opacity: number;
  font: CaptionFont;
  bold: boolean;
};

export type CaptionPresetKey = 'solid' | 'yellow-hc' | 'soft-pill' | 'paper';

export type VideoFilterOptions = {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  invert: boolean;
  grayscale: boolean;
};

export type VideoFilterPresetKey = 'normal' | 'brighter' | 'hc' | 'warm' | 'dark-slides';

export type LoopState = {
  a: number | null;
  b: number | null;
};

export type StorageState = {
  migratedV3?: boolean;
  presets: number[];
  speed: number | null;
  theme: Theme;
  activeTab: TabId;
  captionsEnabled: boolean;
  captions: CaptionOptions;
  videoFilter: VideoFilterOptions;
};

export type ExtensionCommand = {
  name?: string;
  shortcut?: string;
};

export type TabMessage =
  | { type: 'GET_STATE' }
  | { type: 'SET_SPEED'; speed: number | null; showOsd?: boolean }
  | { type: 'STEP_SPEED'; delta: number }
  | { type: 'SEEK_BY'; seconds: number }
  | { type: 'TOGGLE_PIP' }
  | { type: 'LOOP_ACTION'; action: 'setA' | 'setB' | 'clear' };

export type TabResponse = {
  ok: boolean;
  hasVideo?: boolean;
  speed?: number | null;
  desiredSpeed?: number | null;
  currentTime?: number;
  duration?: number;
  paused?: boolean;
  pipSupported?: boolean;
  pipEnabled?: boolean;
  pipActive?: boolean;
  loop?: LoopState;
  error?: string;
};
