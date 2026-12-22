import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type {
  CaptionOptions,
  CaptionPresetKey,
  ExtensionCommand,
  LoopState,
  TabId,
  Theme,
  VideoFilterOptions,
  VideoFilterPresetKey,
} from './types';
import {
  CAPTION_PRESETS,
  DEFAULT_CAPTIONS,
  DEFAULT_PRESETS,
  DEFAULT_VIDEO_FILTER,
  TAB_ORDER,
  VIDEO_FILTER_PRESETS,
} from './lib/constants';
import {
  getCommands,
  loadAndMigrateStorage,
  sendToUdemyTab,
  storageSet,
  syncColorSchemeMeta,
} from './lib/extensionApi';
import { getNextTheme, normalizePresets, roundSpeed } from './lib/utils';
import { Header } from './components/Header';
import { SpeedTab } from './components/SpeedTab';
import { CaptionsTab } from './components/CaptionsTab';
import { VideoTab } from './components/VideoTab';
import { Banners } from './components/Banners';

const TAB_LABELS: Record<TabId, string> = {
  speed: 'Speed',
  captions: 'Captions',
  video: 'Video & UI',
};

function clampSpeed(value: number): number {
  if (!Number.isFinite(value)) return 1.0;
  return roundSpeed(Math.min(4.0, Math.max(0.25, value)));
}

function normalizeReturnedSpeed(raw: number | null | undefined): number {
  if (raw == null) return 1.0;
  const rounded = roundSpeed(Number(raw));
  return Number.isFinite(rounded) ? rounded : 1.0;
}

export function App() {
  const [presets, setPresets] = useState<number[]>(() => [...DEFAULT_PRESETS]);
  const [speed, setSpeed] = useState<number | null>(null);
  const [liveSpeed, setLiveSpeed] = useState<number>(1.0);
  const [hasVideo, setHasVideo] = useState<boolean>(false);
  const [onUdemy, setOnUdemy] = useState<boolean>(false);
  const [pipActive, setPipActive] = useState<boolean>(false);
  const [pipSupported, setPipSupported] = useState<boolean>(false);
  const [loop, setLoop] = useState<LoopState>({ a: null, b: null });
  const [theme, setTheme] = useState<Theme>('dark');
  const [activeTab, setActiveTab] = useState<TabId>('speed');
  const [captionsEnabled, setCaptionsEnabled] = useState<boolean>(true);
  const [captions, setCaptions] = useState<CaptionOptions>({ ...DEFAULT_CAPTIONS });
  const [videoFilter, setVideoFilter] = useState<VideoFilterOptions>({ ...DEFAULT_VIDEO_FILTER });
  const [commands, setCommands] = useState<ExtensionCommand[] | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    speed: null,
    captions: null,
    video: null,
  });
  const presetsRef = useRef<number[]>(presets);
  const captionsEnabledRef = useRef<boolean>(captionsEnabled);
  const captionsRef = useRef<CaptionOptions>(captions);
  const videoFilterRef = useRef<VideoFilterOptions>(videoFilter);
  const capSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vfSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  presetsRef.current = presets;
  captionsEnabledRef.current = captionsEnabled;
  captionsRef.current = captions;
  videoFilterRef.current = videoFilter;

  const clearStatus = useCallback(() => {
    if (statusHideTimerRef.current !== null) {
      clearTimeout(statusHideTimerRef.current);
      statusHideTimerRef.current = null;
    }
    setStatusMsg('');
  }, []);

  const showStatus = useCallback((text: string, autoHideMs = 0) => {
    if (statusHideTimerRef.current !== null) {
      clearTimeout(statusHideTimerRef.current);
      statusHideTimerRef.current = null;
    }
    setStatusMsg(text);
    if (autoHideMs > 0) {
      statusHideTimerRef.current = setTimeout(() => {
        statusHideTimerRef.current = null;
        setStatusMsg('');
      }, autoHideMs);
    }
  }, []);

  const clearError = useCallback(() => {
    setErrorMsg('');
  }, []);

  const showError = useCallback((text: string) => {
    setErrorMsg(text);
  }, []);

  const cancelCapTimer = useCallback(() => {
    if (capSaveTimerRef.current !== null) {
      clearTimeout(capSaveTimerRef.current);
      capSaveTimerRef.current = null;
    }
  }, []);

  const cancelVfTimer = useCallback(() => {
    if (vfSaveTimerRef.current !== null) {
      clearTimeout(vfSaveTimerRef.current);
      vfSaveTimerRef.current = null;
    }
  }, []);

  const flushPendingSaves = useCallback(() => {
    const batch: Partial<{ captions: CaptionOptions; videoFilter: VideoFilterOptions }> = {};
    if (capSaveTimerRef.current !== null) {
      clearTimeout(capSaveTimerRef.current);
      capSaveTimerRef.current = null;
      batch.captions = captionsRef.current;
    }
    if (vfSaveTimerRef.current !== null) {
      clearTimeout(vfSaveTimerRef.current);
      vfSaveTimerRef.current = null;
      batch.videoFilter = videoFilterRef.current;
    }
    if (Object.keys(batch).length > 0) {
      void storageSet(batch);
    }
  }, []);

  const scheduleSaveCaptions = useCallback((next: CaptionOptions, immediate = false) => {
    cancelCapTimer();
    if (immediate) {
      void storageSet({ captions: next });
      return;
    }
    capSaveTimerRef.current = setTimeout(() => {
      capSaveTimerRef.current = null;
      void storageSet({ captions: captionsRef.current });
    }, 60);
  }, [cancelCapTimer]);

  const scheduleSaveVideoFilter = useCallback((next: VideoFilterOptions, immediate = false) => {
    cancelVfTimer();
    if (immediate) {
      void storageSet({ videoFilter: next });
      return;
    }
    vfSaveTimerRef.current = setTimeout(() => {
      vfSaveTimerRef.current = null;
      void storageSet({ videoFilter: videoFilterRef.current });
    }, 80);
  }, [cancelVfTimer]);

  useEffect(() => {
    syncColorSchemeMeta(theme);
  }, [theme]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSaves();
      }
    };

    window.addEventListener('pagehide', flushPendingSaves);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', flushPendingSaves);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPendingSaves();
      if (statusHideTimerRef.current !== null) {
        clearTimeout(statusHideTimerRef.current);
        statusHideTimerRef.current = null;
      }
    };
  }, [flushPendingSaves]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const stored = await loadAndMigrateStorage();
      if (!active) return;

      presetsRef.current = stored.presets;
      captionsRef.current = stored.captions;
      videoFilterRef.current = stored.videoFilter;

      setPresets(stored.presets);
      setSpeed(stored.speed);
      setTheme(stored.theme);
      setActiveTab(stored.activeTab);
      setCaptionsEnabled(stored.captionsEnabled);
      setCaptions(stored.captions);
      setVideoFilter(stored.videoFilter);
      syncColorSchemeMeta(stored.theme);

      const loadedCommands = await getCommands();
      if (!active) return;
      setCommands(loadedCommands);

      const res = await sendToUdemyTab({ type: 'GET_STATE' });
      if (!active) return;

      if (!res.ok) {
        setOnUdemy(res.onUdemy);
        setHasVideo(false);
        setPipActive(false);
        setPipSupported(false);
        showError(res.error);
        return;
      }

      setOnUdemy(true);
      clearError();

      const data = res.data;
      if (!data || !data.ok) {
        return;
      }

      const nextHasVideo = Boolean(data.hasVideo);
      setHasVideo(nextHasVideo);
      if (nextHasVideo) {
        const live = Number(data.speed);
        setLiveSpeed(
          Number.isFinite(live) && live >= 0.25 && live <= 4.0 ? roundSpeed(live) : 1.0,
        );
        clearStatus();
      } else {
        const savedDef = stored.speed !== null ? `${stored.speed.toFixed(2)}x` : '1.00x';
        showStatus(`No active video on this tab (default: ${savedDef}).`);
      }

      setPipActive(Boolean(data.pipActive));
      setPipSupported(Boolean(data.pipSupported ?? data.pipEnabled));
      setLoop(
        data.loop && typeof data.loop === 'object'
          ? { a: data.loop.a ?? null, b: data.loop.b ?? null }
          : { a: null, b: null },
      );
    };

    void init();
    return () => {
      active = false;
    };
  }, [clearError, clearStatus, showError, showStatus]);

  const handleSelectTheme = useCallback(async (nextTheme: Theme) => {
    setTheme(nextTheme);
    syncColorSchemeMeta(nextTheme);
    await storageSet({ theme: nextTheme });
  }, []);

  const handleCycleTheme = useCallback(() => {
    void handleSelectTheme(getNextTheme(theme));
  }, [handleSelectTheme, theme]);

  const handleSelectTab = useCallback(async (nextTab: TabId, focusTab = false) => {
    setActiveTab(nextTab);
    if (focusTab) {
      tabRefs.current[nextTab]?.focus();
    }
    await storageSet({ activeTab: nextTab });
  }, []);

  const handleTabKeyDown = useCallback((e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let targetIdx = -1;
    if (e.key === 'ArrowRight') {
      targetIdx = (index + 1) % TAB_ORDER.length;
    } else if (e.key === 'ArrowLeft') {
      targetIdx = (index - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = TAB_ORDER.length - 1;
    }
    if (targetIdx !== -1) {
      e.preventDefault();
      void handleSelectTab(TAB_ORDER[targetIdx], true);
    }
  }, [handleSelectTab]);

  const handleSetSpeed = useCallback(async (nextSpeed: number) => {
    const target = clampSpeed(nextSpeed);
    const res = await sendToUdemyTab({
      type: 'SET_SPEED',
      speed: target,
      showOsd: true,
    });

    if (!res.ok) {
      setOnUdemy(res.onUdemy);
      if (!res.onUdemy) {
        setHasVideo(false);
      }
      showError(res.error);
      return;
    }

    setOnUdemy(true);
    clearError();

    const data = res.data;
    if (!data || !data.ok) return;

    const normalizedReturned = normalizeReturnedSpeed(data.speed);
    const storedSpeed = normalizedReturned === 1.0 ? null : normalizedReturned;
    setSpeed(storedSpeed);

    if (data.hasVideo) {
      setHasVideo(true);
      setLiveSpeed(normalizedReturned);
      clearStatus();
    } else {
      setHasVideo(false);
      const savedLabel = storedSpeed === null ? '1.00x' : `${storedSpeed.toFixed(2)}x`;
      showStatus(`No active video on this tab — saved ${savedLabel} as default.`);
    }
  }, [clearError, clearStatus, showError, showStatus]);

  const handleStepSpeed = useCallback(async (delta: number) => {
    const res = await sendToUdemyTab({ type: 'STEP_SPEED', delta });

    if (!res.ok) {
      setOnUdemy(res.onUdemy);
      if (!res.onUdemy) {
        setHasVideo(false);
      }
      showError(res.error);
      return;
    }

    setOnUdemy(true);
    clearError();

    const data = res.data;
    if (!data || !data.ok) return;

    const normalizedReturned = normalizeReturnedSpeed(data.speed);
    const storedSpeed = normalizedReturned === 1.0 ? null : normalizedReturned;
    setSpeed(storedSpeed);

    if (data.hasVideo) {
      setHasVideo(true);
      setLiveSpeed(normalizedReturned);
      clearStatus();
    } else {
      setHasVideo(false);
      showStatus(`No active video on this tab — default speed is ${normalizedReturned.toFixed(2)}x.`);
    }
  }, [clearError, clearStatus, showError, showStatus]);

  const handleAddPreset = useCallback(async (presetSpeed: number) => {
    const nextPresets = normalizePresets([...presetsRef.current, presetSpeed]);
    presetsRef.current = nextPresets;
    setPresets(nextPresets);
    await storageSet({ presets: nextPresets });
    await handleSetSpeed(presetSpeed);
  }, [handleSetSpeed]);

  const handleRemovePreset = useCallback(async (speedToRemove: number) => {
    const nextPresets = presetsRef.current.filter((p) => p !== speedToRemove);
    presetsRef.current = nextPresets;
    setPresets(nextPresets);
    await storageSet({ presets: nextPresets });
  }, []);

  const handleSeek = useCallback(async (seconds: number) => {
    const res = await sendToUdemyTab({ type: 'SEEK_BY', seconds });

    if (!res.ok) {
      setOnUdemy(res.onUdemy);
      if (!res.onUdemy) {
        setHasVideo(false);
      }
      showError(res.error);
      return;
    }

    setOnUdemy(true);
    clearError();

    const data = res.data;
    if (!data || !data.ok) {
      showStatus(data?.error || 'Could not seek video.', 3000);
      return;
    }
    if (!data.hasVideo) {
      showStatus('No active video on this tab to seek.', 3000);
    }
  }, [clearError, showError, showStatus]);

  const handleLoopAction = useCallback(async (action: 'setA' | 'setB' | 'clear') => {
    const res = await sendToUdemyTab({ type: 'LOOP_ACTION', action });

    if (!res.ok) {
      setOnUdemy(res.onUdemy);
      if (!res.onUdemy) {
        setHasVideo(false);
      }
      showError(res.error);
      return;
    }

    setOnUdemy(true);
    clearError();

    const data = res.data;
    if (!data || !data.ok) {
      showStatus(data?.error || 'Could not update A–B loop.', 3000);
      return;
    }
    if (!data.hasVideo) {
      showStatus('No active video on this tab for A–B loop.', 3000);
      return;
    }

    setHasVideo(true);
    setLoop(
      data.loop && typeof data.loop === 'object'
        ? { a: data.loop.a ?? null, b: data.loop.b ?? null }
        : { a: null, b: null },
    );
    clearStatus();
  }, [clearError, clearStatus, showError, showStatus]);

  const handleTogglePip = useCallback(async () => {
    const res = await sendToUdemyTab({ type: 'TOGGLE_PIP' });

    if (!res.ok) {
      setOnUdemy(res.onUdemy);
      if (!res.onUdemy) {
        setHasVideo(false);
      }
      showError(res.error);
      return;
    }

    setOnUdemy(true);
    clearError();

    const data = res.data;
    if (typeof data.hasVideo === 'boolean') {
      setHasVideo(data.hasVideo);
    }
    if (data.pipSupported !== undefined || data.pipEnabled !== undefined) {
      setPipSupported(Boolean(data.pipSupported ?? data.pipEnabled));
    }
    if (data.pipActive !== undefined) {
      setPipActive(Boolean(data.pipActive));
    }

    if (!data.ok) {
      showStatus(data.error || 'Could not toggle Picture-in-Picture.', 3500);
      return;
    }
    if (!data.hasVideo) {
      setPipActive(false);
      showStatus('No active video on this tab.', 3000);
    } else if (data.error) {
      showStatus(data.error, 3500);
    }
  }, [clearError, showError, showStatus]);

  const handleToggleCaptionsEnabled = useCallback(async () => {
    const next = !captionsEnabledRef.current;
    captionsEnabledRef.current = next;
    setCaptionsEnabled(next);
    await storageSet({ captionsEnabled: next });
  }, []);

  const handleApplyCaptionPreset = useCallback((key: CaptionPresetKey) => {
    const preset = CAPTION_PRESETS[key];
    if (!preset) return;
    const next: CaptionOptions = { ...captionsRef.current, ...preset };
    captionsRef.current = next;
    setCaptions(next);
    setCaptionsEnabled(true);
    cancelCapTimer();
    void storageSet({ captionsEnabled: true, captions: next });
  }, [cancelCapTimer]);

  const handleUpdateCaption = useCallback(<K extends keyof CaptionOptions>(
    key: K,
    value: CaptionOptions[K],
    immediate = false,
  ) => {
    const next: CaptionOptions = { ...captionsRef.current, [key]: value };
    captionsRef.current = next;
    setCaptions(next);
    scheduleSaveCaptions(next, immediate);
  }, [scheduleSaveCaptions]);

  const handleSelectColor = useCallback((color: string) => {
    const next: CaptionOptions = { ...captionsRef.current, color };
    if (color === '#000000' && (next.bg === 'solid' || next.bg === 'pill')) {
      next.bg = 'light';
      showStatus('Switched backdrop to Light for contrast.', 2800);
    }
    captionsRef.current = next;
    setCaptions(next);
    scheduleSaveCaptions(next, true);
  }, [scheduleSaveCaptions, showStatus]);

  const handleCommitCaptions = useCallback(() => {
    scheduleSaveCaptions(captionsRef.current, true);
  }, [scheduleSaveCaptions]);

  const handleResetCaptions = useCallback(() => {
    const next: CaptionOptions = { ...DEFAULT_CAPTIONS };
    captionsRef.current = next;
    setCaptions(next);
    setCaptionsEnabled(true);
    cancelCapTimer();
    void storageSet({ captionsEnabled: true, captions: next });
    showStatus('Captions reset to defaults.', 2000);
  }, [cancelCapTimer, showStatus]);

  const handleApplyVideoPreset = useCallback((key: VideoFilterPresetKey) => {
    const preset = VIDEO_FILTER_PRESETS[key];
    if (!preset) return;
    const next: VideoFilterOptions = { ...preset };
    videoFilterRef.current = next;
    setVideoFilter(next);
    scheduleSaveVideoFilter(next, true);
  }, [scheduleSaveVideoFilter]);

  const handleUpdateFilter = useCallback(<K extends keyof VideoFilterOptions>(
    key: K,
    value: VideoFilterOptions[K],
    immediate = false,
  ) => {
    const next: VideoFilterOptions = { ...videoFilterRef.current, [key]: value };
    videoFilterRef.current = next;
    setVideoFilter(next);
    scheduleSaveVideoFilter(next, immediate);
  }, [scheduleSaveVideoFilter]);

  const handleCommitVideoFilter = useCallback(() => {
    scheduleSaveVideoFilter(videoFilterRef.current, true);
  }, [scheduleSaveVideoFilter]);

  const handleResetVideoFilters = useCallback(() => {
    const next: VideoFilterOptions = { ...DEFAULT_VIDEO_FILTER };
    videoFilterRef.current = next;
    setVideoFilter(next);
    scheduleSaveVideoFilter(next, true);
    showStatus('Video filters reset to normal.', 2000);
  }, [scheduleSaveVideoFilter, showStatus]);

  return (
    <>
      <Header
        theme={theme}
        hasVideo={hasVideo}
        liveSpeed={liveSpeed}
        speed={speed}
        onCycleTheme={handleCycleTheme}
      />

      <nav className="tablist" role="tablist" aria-label="Udemy Turbo controls">
        {TAB_ORDER.map((tabId, index) => {
          const isSelected = activeTab === tabId;
          return (
            <button
              key={tabId}
              ref={(el) => {
                tabRefs.current[tabId] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${tabId}`}
              className="tab-btn"
              data-tab={tabId}
              aria-selected={isSelected}
              aria-controls={`panel-${tabId}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => void handleSelectTab(tabId, false)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {TAB_LABELS[tabId]}
            </button>
          );
        })}
      </nav>

      <main className="main-panel">
        <SpeedTab
          hidden={activeTab !== 'speed'}
          presets={presets}
          hasVideo={hasVideo}
          liveSpeed={liveSpeed}
          speed={speed}
          loop={loop}
          commands={commands}
          onStepSpeed={(delta) => void handleStepSpeed(delta)}
          onSetSpeed={(target) => void handleSetSpeed(target)}
          onAddPreset={handleAddPreset}
          onRemovePreset={handleRemovePreset}
          onSeek={(seconds) => void handleSeek(seconds)}
          onLoopAction={(action) => void handleLoopAction(action)}
          onShowStatus={showStatus}
        />

        <CaptionsTab
          hidden={activeTab !== 'captions'}
          captionsEnabled={captionsEnabled}
          captions={captions}
          onToggleEnabled={() => void handleToggleCaptionsEnabled()}
          onApplyPreset={handleApplyCaptionPreset}
          onUpdateCaption={handleUpdateCaption}
          onSelectColor={handleSelectColor}
          onCommitSave={handleCommitCaptions}
          onReset={handleResetCaptions}
        />

        <VideoTab
          hidden={activeTab !== 'video'}
          onUdemy={onUdemy}
          hasVideo={hasVideo}
          pipSupported={pipSupported}
          pipActive={pipActive}
          videoFilter={videoFilter}
          theme={theme}
          onTogglePip={() => void handleTogglePip()}
          onApplyPreset={handleApplyVideoPreset}
          onUpdateFilter={handleUpdateFilter}
          onCommitSave={handleCommitVideoFilter}
          onResetFilters={handleResetVideoFilters}
          onSelectTheme={(nextTheme) => void handleSelectTheme(nextTheme)}
        />
      </main>

      <Banners statusMsg={statusMsg} errorMsg={errorMsg} />
    </>
  );
}

export default App;
