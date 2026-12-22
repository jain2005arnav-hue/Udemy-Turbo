import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import type { ExtensionCommand, LoopState } from '../types';
import { SHORTCUT_ORDER, SKIP_OPTIONS, STEP_OPTIONS } from '../lib/constants';
import { formatShortcutParts, formatTime, roundSpeed } from '../lib/utils';

export interface SpeedTabProps {
  hidden: boolean;
  presets: number[];
  hasVideo: boolean;
  liveSpeed: number;
  speed: number | null;
  loop: LoopState;
  commands: ExtensionCommand[] | null;
  onStepSpeed: (delta: number) => void;
  onSetSpeed: (speed: number) => void;
  onAddPreset: (speed: number) => void | Promise<void>;
  onRemovePreset: (speed: number) => void | Promise<void>;
  onSeek: (seconds: number) => void;
  onLoopAction: (action: 'setA' | 'setB' | 'clear') => void;
  onShowStatus: (text: string, autoHideMs?: number) => void;
}

export function SpeedTab({
  hidden,
  presets,
  hasVideo,
  liveSpeed,
  speed,
  loop,
  commands,
  onStepSpeed,
  onSetSpeed,
  onAddPreset,
  onRemovePreset,
  onSeek,
  onLoopAction,
  onShowStatus,
}: SpeedTabProps) {
  const [inputValue, setInputValue] = useState('');
  const speedInputRef = useRef<HTMLInputElement | null>(null);
  const chipBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocusRef = useRef<number | null>(null);

  useEffect(() => {
    const target = pendingFocusRef.current;
    if (target === null) return;
    pendingFocusRef.current = null;

    if (presets.length > 0 && target >= 0) {
      const clampedIdx = Math.min(target, presets.length - 1);
      chipBtnRefs.current[clampedIdx]?.focus();
    } else {
      speedInputRef.current?.focus();
    }
  }, [presets]);

  const referenceSpeed = hasVideo ? liveSpeed : (speed ?? 1.0);

  const hasA = typeof loop.a === 'number' && Number.isFinite(loop.a);
  const hasB = typeof loop.b === 'number' && Number.isFinite(loop.b);
  const loopActive = hasA || hasB;
  const loopLabel = !hasA && !hasB
    ? 'Off'
    : hasA && !hasB
      ? `A ${formatTime(loop.a as number)} → —`
      : `${formatTime(loop.a as number)} → ${formatTime(loop.b as number)}`;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const val = parseFloat(inputValue);
    if (!Number.isFinite(val) || val < 0.25 || val > 4.0) {
      onShowStatus('Enter a speed between 0.25 and 4.0.', 3000);
      speedInputRef.current?.focus();
      return;
    }
    const rounded = roundSpeed(val);
    setInputValue('');
    await onAddPreset(rounded);
  };

  const handleRemoveClick = (presetSpeed: number, idx: number) => {
    const remaining = presets.length - 1;
    pendingFocusRef.current = remaining > 0 ? Math.min(idx, remaining - 1) : -1;
    void onRemovePreset(presetSpeed);
  };

  const renderShortcuts = () => {
    if (!Array.isArray(commands)) {
      return 'Shortcuts customizable in extension settings';
    }

    const byName = new Map<string, string>();
    for (const cmd of commands) {
      if (
        cmd
        && typeof cmd.name === 'string'
        && typeof cmd.shortcut === 'string'
        && cmd.shortcut.trim()
      ) {
        byName.set(cmd.name, cmd.shortcut.trim());
      }
    }

    const bound = SHORTCUT_ORDER
      .filter((entry) => byName.has(entry.name))
      .map((entry) => ({ ...entry, shortcut: byName.get(entry.name) as string }));

    if (bound.length === 0) {
      return 'No shortcuts bound — set in extension shortcuts';
    }

    return bound.map((entry) => {
      const parts = formatShortcutParts(entry.shortcut);
      return (
        <span key={entry.name} className="shortcut-item">
          {parts.map((keyText, idx) => (
            <Fragment key={`${entry.name}-${idx}`}>
              {idx > 0 ? '+' : null}
              <kbd>{keyText}</kbd>
            </Fragment>
          ))}
          <span className="shortcut-label">{entry.label}</span>
        </span>
      );
    });
  };

  return (
    <section
      id="panel-speed"
      className="tab-panel"
      role="tabpanel"
      aria-labelledby="tab-speed"
      tabIndex={0}
      hidden={hidden}
    >
      <div className="section">
        <div className="section-label">Fine Step</div>
        <div className="step-bar" role="group" aria-label="Adjust playback speed">
          {STEP_OPTIONS.map((opt) => (
            <button
              key={opt.delta}
              type="button"
              className={opt.isReset ? 'step-btn step-reset' : 'step-btn'}
              data-step={opt.delta}
              aria-label={opt.aria}
              onClick={() => onStepSpeed(opt.delta)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section-label">Saved Speeds</div>
        <div className="presets-grid" id="presets" role="group" aria-label="Saved speed presets">
          {presets.length === 0 ? (
            <span className="empty-note">No saved speeds yet. Add one below.</span>
          ) : (
            presets.map((presetSpeed, idx) => {
              const isActive = Math.abs(presetSpeed - referenceSpeed) < 0.01;
              return (
                <div
                  key={presetSpeed}
                  className={isActive ? 'chip-wrap is-active' : 'chip-wrap'}
                >
                  <button
                    ref={(el) => {
                      chipBtnRefs.current[idx] = el;
                    }}
                    type="button"
                    className="chip-btn"
                    aria-pressed={isActive}
                    onClick={() => onSetSpeed(presetSpeed)}
                  >
                    {`${presetSpeed}x`}
                  </button>
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Remove ${presetSpeed}x`}
                    title={`Remove ${presetSpeed}x`}
                    onClick={() => handleRemoveClick(presetSpeed, idx)}
                  >
                    ×
                  </button>
                </div>
              );
            })
          )}
        </div>

        <form id="addForm" className="add-form" noValidate onSubmit={handleSubmit}>
          <label htmlFor="speedInput" className="sr-only">
            Custom speed between 0.25 and 4.0
          </label>
          <input
            ref={speedInputRef}
            type="number"
            id="speedInput"
            step="0.05"
            min="0.25"
            max="4"
            placeholder="Custom (0.25 – 4.0)"
            inputMode="decimal"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            + Add
          </button>
        </form>
      </div>

      <div className="divider" />

      <div className="section">
        <div className="section-label">Quick Skip</div>
        <div className="skip-grid" role="group" aria-label="Seek video">
          {SKIP_OPTIONS.map((seconds) => {
            const label = seconds > 0 ? `+${seconds}s` : `${seconds}s`;
            const aria = seconds > 0
              ? `Skip forward ${seconds} seconds`
              : `Skip back ${Math.abs(seconds)} seconds`;
            return (
              <button
                key={seconds}
                type="button"
                className="mini-btn"
                data-seek={seconds}
                aria-label={aria}
                onClick={() => onSeek(seconds)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="section">
        <div className="section-row">
          <span className="section-label">A–B Loop</span>
          <span
            id="loopStatus"
            className={loopActive ? 'mono-badge is-active' : 'mono-badge'}
            aria-live="polite"
          >
            {loopLabel}
          </span>
        </div>
        <div className="loop-row" role="group" aria-label="A-B loop controls">
          <button
            type="button"
            className="btn-surface loop-btn"
            id="loopSetA"
            aria-pressed={hasA}
            onClick={() => onLoopAction('setA')}
          >
            Set A
          </button>
          <button
            type="button"
            className="btn-surface loop-btn"
            id="loopSetB"
            aria-pressed={hasB}
            onClick={() => onLoopAction('setB')}
          >
            Set B
          </button>
          <button
            type="button"
            className="btn-surface loop-btn"
            id="loopClear"
            disabled={!loopActive}
            onClick={() => onLoopAction('clear')}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="hint" id="shortcutHint" role="note" aria-label="Keyboard shortcuts">
        {renderShortcuts()}
      </div>
    </section>
  );
}
