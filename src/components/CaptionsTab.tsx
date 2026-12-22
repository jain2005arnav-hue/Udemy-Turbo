import type { CaptionBg, CaptionFont, CaptionOptions, CaptionPresetKey } from '../types';
import { COLOR_SWATCHES } from '../lib/constants';
import { buildCaptionPreviewStyle, isCaptionPresetActive } from '../lib/utils';
import { RangeRow } from './RangeRow';

const CAPTION_PRESET_BUTTONS: readonly { key: CaptionPresetKey; label: string }[] = [
  { key: 'solid', label: 'Solid' },
  { key: 'yellow-hc', label: 'Yellow HC' },
  { key: 'soft-pill', label: 'Soft Pill' },
  { key: 'paper', label: 'Paper' },
];

export interface CaptionsTabProps {
  hidden: boolean;
  captionsEnabled: boolean;
  captions: CaptionOptions;
  onToggleEnabled: () => void;
  onApplyPreset: (key: CaptionPresetKey) => void;
  onUpdateCaption: <K extends keyof CaptionOptions>(
    key: K,
    value: CaptionOptions[K],
    immediate?: boolean,
  ) => void;
  onSelectColor: (color: string) => void;
  onCommitSave: () => void;
  onReset: () => void;
}

export function CaptionsTab({
  hidden,
  captionsEnabled,
  captions,
  onToggleEnabled,
  onApplyPreset,
  onUpdateCaption,
  onSelectColor,
  onCommitSave,
  onReset,
}: CaptionsTabProps) {
  return (
    <section
      id="panel-captions"
      className="tab-panel"
      role="tabpanel"
      aria-labelledby="tab-captions"
      tabIndex={0}
      hidden={hidden}
    >
      <div className="section">
        <div className="section-row">
          <span className="section-label">Custom Captions</span>
          <button
            type="button"
            className="toggle-btn"
            id="capEnabledBtn"
            aria-pressed={captionsEnabled}
            onClick={onToggleEnabled}
          >
            {captionsEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div
          className={captionsEnabled ? 'cap-preview-stage' : 'cap-preview-stage is-disabled'}
          role="region"
          aria-label="Caption style preview"
        >
          <span
            className="cap-preview-hint"
            id="capPreviewOffHint"
            hidden={captionsEnabled}
          >
            Custom captions off
          </span>
          <span
            className="cap-preview-cue"
            id="capPreview"
            style={buildCaptionPreviewStyle(captions, captionsEnabled)}
          >
            Sample caption preview
          </span>
        </div>
      </div>

      <div className="section">
        <div className="section-label">Presets</div>
        <div
          className="preset-chips-row"
          id="capPresets"
          role="group"
          aria-label="Caption style presets"
        >
          {CAPTION_PRESET_BUTTONS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="mini-btn"
              data-cap-preset={key}
              aria-pressed={isCaptionPresetActive(captions, key)}
              onClick={() => onApplyPreset(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="section stack">
        <RangeRow
          id="capSize"
          label="Size"
          min={12}
          max={40}
          step={1}
          value={captions.size}
          unit="px"
          onChange={(val) => onUpdateCaption('size', val, false)}
          onCommit={onCommitSave}
        />

        <RangeRow
          id="capOffset"
          label="Lift"
          min={0}
          max={160}
          step={4}
          value={captions.offset}
          unit="px"
          onChange={(val) => onUpdateCaption('offset', val, false)}
          onCommit={onCommitSave}
        />

        <RangeRow
          id="capOpacity"
          label="Opacity"
          min={0}
          max={100}
          step={5}
          value={captions.opacity}
          unit="%"
          onChange={(val) => onUpdateCaption('opacity', val, false)}
          onCommit={onCommitSave}
        />

        <div className="control-row">
          <span className="control-label" id="capColorLabel">
            Color
          </span>
          <div className="swatches" id="capColors" role="group" aria-labelledby="capColorLabel">
            {COLOR_SWATCHES.map((swatch) => {
              const isSelected = captions.color === swatch.color;
              return (
                <button
                  key={swatch.color}
                  type="button"
                  className="swatch"
                  data-color={swatch.color}
                  aria-label={swatch.label}
                  aria-pressed={isSelected}
                  title={swatch.label}
                  onClick={() => onSelectColor(swatch.color)}
                >
                  <svg
                    className={swatch.darkCheck ? 'swatch-check check-dark' : 'swatch-check check-light'}
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3.5 8.2L6.6 11.3L12.5 4.8"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>

        <div className="select-grid">
          <div className="field-col">
            <label htmlFor="capBg" className="field-label">
              Backdrop
            </label>
            <select
              id="capBg"
              value={captions.bg}
              onChange={(e) => onUpdateCaption('bg', e.target.value as CaptionBg, true)}
            >
              <option value="solid">Solid dark</option>
              <option value="pill">Translucent pill</option>
              <option value="light">Light box</option>
              <option value="shadow">Shadow only</option>
              <option value="none">None</option>
            </select>
          </div>

          <div className="field-col">
            <label htmlFor="capFont" className="field-label">
              Font
            </label>
            <select
              id="capFont"
              value={captions.font}
              onChange={(e) => onUpdateCaption('font', e.target.value as CaptionFont, true)}
            >
              <option value="sans">Sans-serif</option>
              <option value="readable">Readable</option>
              <option value="mono">Monospace</option>
              <option value="serif">Serif</option>
            </select>
          </div>
        </div>

        <div className="action-pair">
          <button
            type="button"
            className="toggle-btn"
            id="capBold"
            aria-pressed={captions.bold}
            onClick={() => onUpdateCaption('bold', !captions.bold, true)}
          >
            Bold text
          </button>
          <button
            type="button"
            className="btn-surface"
            id="capResetBtn"
            onClick={onReset}
          >
            Reset Captions
          </button>
        </div>
      </div>
    </section>
  );
}
