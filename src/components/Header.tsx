import type { Theme } from '../types';
import { THEME_LABELS } from '../lib/constants';
import { getNextTheme } from '../lib/utils';

export interface HeaderProps {
  theme: Theme;
  hasVideo: boolean;
  liveSpeed: number;
  speed: number | null;
  onCycleTheme: () => void;
}

export function Header({
  theme,
  hasVideo,
  liveSpeed,
  speed,
  onCycleTheme,
}: HeaderProps) {
  const nextTheme = getNextTheme(theme);
  const currentLabel = THEME_LABELS[theme];
  const nextLabel = THEME_LABELS[nextTheme];

  const defaultSpeedText = speed !== null ? `${speed.toFixed(2)}x` : '1.00x';
  const speedText = hasVideo ? `${Number(liveSpeed).toFixed(2)}x` : 'No video';
  const speedAriaLabel = hasVideo
    ? `Current video speed ${Number(liveSpeed).toFixed(2)}x`
    : `No active video. Default speed ${defaultSpeedText}`;

  return (
    <header className="header">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M4.5 6L12.5 12L4.5 18V6Z" className="brand-chevron-back" />
            <path d="M11 6L19 12L11 18V6Z" className="brand-chevron-front" />
          </svg>
        </div>
        <div className="title-group">
          <h1 className="title">Udemy Turbo</h1>
          <span className="subtitle">v6.0</span>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          id="themeCycleBtn"
          className="icon-btn"
          aria-label={`Theme: ${currentLabel}. Click to switch to ${nextLabel}`}
          title={`Theme: ${currentLabel} (next: ${nextLabel})`}
          onClick={onCycleTheme}
        >
          {theme === 'dark' && (
            <svg
              id="themeIconDark"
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
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
          {theme === 'light' && (
            <svg
              id="themeIconLight"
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
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          )}
          {theme === 'hc' && (
            <svg
              id="themeIconHc"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" />
            </svg>
          )}
        </button>

        <output
          className={hasVideo ? 'status-pill' : 'status-pill is-idle'}
          id="currentSpeed"
          aria-live="polite"
          aria-label={speedAriaLabel}
        >
          {speedText}
        </output>
      </div>
    </header>
  );
}
