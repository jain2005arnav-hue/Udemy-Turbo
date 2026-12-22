import type { Theme, VideoFilterOptions, VideoFilterPresetKey } from '../types';
import { THEME_LABELS, THEME_ORDER } from '../lib/constants';
import { isVideoFilterPresetActive } from '../lib/utils';
import { RangeRow } from './RangeRow';

const VIDEO_PRESET_BUTTONS: readonly {
  key: VideoFilterPresetKey;
  label: string;
  span2?: boolean;
}[] = [
  { key: 'normal', label: 'Normal' },
  { key: 'brighter', label: 'Brighter' },
  { key: 'hc', label: 'High Contrast' },
  { key: 'warm', label: 'Night / Warm' },
  { key: 'dark-slides', label: 'Dark Slides', span2: true },
];

export interface VideoTabProps {
  hidden: boolean;
  onUdemy: boolean;
  hasVideo: boolean;
  pipSupported: boolean;
  pipActive: boolean;
  videoFilter: VideoFilterOptions;
  theme: Theme;
  onTogglePip: () => void;
  onApplyPreset: (key: VideoFilterPresetKey) => void;
  onUpdateFilter: <K extends keyof VideoFilterOptions>(
    key: K,
    value: VideoFilterOptions[K],
    immediate?: boolean,
  ) => void;
  onCommitSave: () => void;
  onResetFilters: () => void;
  onSelectTheme: (theme: Theme) => void;
}

export function VideoTab({
  hidden,
  onUdemy,
  hasVideo,
  pipSupported,
  pipActive,
  videoFilter,
  theme,
  onTogglePip,
  onApplyPreset,
  onUpdateFilter,
  onCommitSave,
  onResetFilters,
  onSelectTheme,
}: VideoTabProps) {
  const canUsePip = hasVideo && pipSupported;

  let pipStateText = 'Off';
  let pipTitle = 'Pop out the lecture video into a floating window';
  if (!onUdemy) {
    pipStateText = '';
    pipTitle = 'Switch to an active Udemy tab first';
  } else if (!hasVideo) {
    pipStateText = 'No video';
    pipTitle = 'No active video found on this Udemy tab';
  } else if (!pipSupported) {
    pipStateText = 'Unavailable';
    pipTitle = "Picture-in-Picture isn't available via this button — use your browser's built-in video PiP button (e.g. on Firefox)";
  } else if (pipActive) {
    pipStateText = 'Active';
    pipTitle = 'Exit Picture-in-Picture and return video to the lecture page';
  }

  return (
    <section
      id="panel-video"
      className="tab-panel"
      role="tabpanel"
      aria-labelledby="tab-video"
      tabIndex={0}
      hidden={hidden}
    >
      <div className="section">
        <button
          type="button"
          className="btn-surface pip-btn"
          id="pipBtn"
          aria-pressed={canUsePip && pipActive}
          disabled={!canUsePip}
          title={pipTitle}
          onClick={onTogglePip}
        >
          <span className="pip-btn-main">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="4" width="20" height="15" rx="2" />
              <rect x="12" y="11" width="7" height="5" rx="1" fill="currentColor" />
            </svg>
            <span id="pipBtnLabel">Picture-in-Picture</span>
          </span>
          <span className="pip-state" id="pipState" aria-hidden="true">
            {pipStateText}
          </span>
        </button>
      </div>

      <div className="divider" />

      <div className="section">
        <div className="section-label">Video Color &amp; Contrast</div>
        <div
          className="vf-presets-grid"
          id="vfPresets"
          role="group"
          aria-label="Video color presets"
        >
          {VIDEO_PRESET_BUTTONS.map(({ key, label, span2 }) => (
            <button
              key={key}
              type="button"
              className={span2 ? 'mini-btn span-2' : 'mini-btn'}
              data-vf-preset={key}
              aria-pressed={isVideoFilterPresetActive(videoFilter, key)}
              onClick={() => onApplyPreset(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="section stack">
        <RangeRow
          id="vfBrightness"
          label="Brightness"
          min={50}
          max={180}
          step={2}
          value={videoFilter.brightness}
          unit="%"
          onChange={(val) => onUpdateFilter('brightness', val, false)}
          onCommit={onCommitSave}
        />

        <RangeRow
          id="vfContrast"
          label="Contrast"
          min={50}
          max={200}
          step={2}
          value={videoFilter.contrast}
          unit="%"
          onChange={(val) => onUpdateFilter('contrast', val, false)}
          onCommit={onCommitSave}
        />

        <RangeRow
          id="vfSaturate"
          label="Saturation"
          min={0}
          max={200}
          step={5}
          value={videoFilter.saturate}
          unit="%"
          onChange={(val) => onUpdateFilter('saturate', val, false)}
          onCommit={onCommitSave}
        />

        <RangeRow
          id="vfSepia"
          label="Warmth"
          min={0}
          max={80}
          step={2}
          value={videoFilter.sepia}
          unit="%"
          onChange={(val) => onUpdateFilter('sepia', val, false)}
          onCommit={onCommitSave}
        />

        <div className="vf-toggle-row">
          <button
            type="button"
            className="toggle-btn"
            id="vfInvert"
            aria-pressed={videoFilter.invert}
            onClick={() => onUpdateFilter('invert', !videoFilter.invert, true)}
          >
            Invert Slides
          </button>
          <button
            type="button"
            className="toggle-btn"
            id="vfGrayscale"
            aria-pressed={videoFilter.grayscale}
            onClick={() => onUpdateFilter('grayscale', !videoFilter.grayscale, true)}
          >
            Grayscale
          </button>
          <button
            type="button"
            className="btn-surface"
            id="vfReset"
            onClick={onResetFilters}
          >
            Reset
          </button>
        </div>
        <p className="field-note">Filters apply in-page (not in PiP / Video Popout).</p>
      </div>

      <div className="divider" />

      <div className="section">
        <div className="section-label" id="themePickerLabel">
          Popup Theme &amp; Contrast
        </div>
        <div
          className="segmented"
          id="themePicker"
          role="group"
          aria-labelledby="themePickerLabel"
        >
          {THEME_ORDER.map((choice) => (
            <button
              key={choice}
              type="button"
              className="seg-btn"
              data-theme-choice={choice}
              aria-pressed={theme === choice}
              onClick={() => onSelectTheme(choice)}
            >
              {THEME_LABELS[choice]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
