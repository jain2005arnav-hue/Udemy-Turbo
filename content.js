(() => {
  if (globalThis.__udemyTurboContentLoaded) return;
  globalThis.__udemyTurboContentLoaded = true;

  const api = globalThis.browser ?? globalThis.chrome;

  const MIN_SPEED = 0.25;
  const MAX_SPEED = 4.0;
  const CAPTION_STYLE_ID = 'udemy-turbo-captions';
  const FILTER_STYLE_ID = 'udemy-turbo-video-filter';
  const OSD_ID = 'udemy-turbo-osd';

  const DEFAULT_CAPTIONS = {
    size: 22,
    offset: 0,
    color: '#ffffff',
    bg: 'solid',
    opacity: 92,
    font: 'sans',
    bold: false,
  };

  const DEFAULT_VIDEO_FILTER = {
    brightness: 100,
    contrast: 100,
    saturate: 100,
    sepia: 0,
    invert: false,
    grayscale: false,
  };

  const HIGH_CONTRAST_FILTER = {
    brightness: 105,
    contrast: 135,
    saturate: 112,
    sepia: 0,
    invert: false,
    grayscale: false,
  };

  const FONT_MAP = {
    sans: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
    readable: '"Atkinson Hyperlegible", Verdana, Tahoma, "Segoe UI", sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    serif: 'Georgia, Cambria, "Times New Roman", serif',
  };

  const VALID_BG_MODES = new Set(['solid', 'pill', 'light', 'shadow', 'none']);

  const MAX_FIGHTBACK_ATTEMPTS = 3;
  const FIGHTBACK_WINDOW_MS = 600;
  const fightbackTracker = new WeakMap();

  let desiredSpeed = null;
  let isApplyingSpeed = false;
  let captionsEnabled = true;
  let captionOpts = { ...DEFAULT_CAPTIONS };
  let videoFilter = { ...DEFAULT_VIDEO_FILTER };
  let loop = { a: null, b: null };
  let lastUrl = location.href;
  let observedVideo = null;
  let pipActive = Boolean(document.pictureInPictureElement);
  let syncScheduled = false;
  let osdFadeTimer = null;
  let osdRemoveTimer = null;

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  function normalizeSpeed(value) {
    if (value == null) return null;
    const num = Number(value);
    if (!Number.isFinite(num)) return null;
    const clamped = round2(Math.min(MAX_SPEED, Math.max(MIN_SPEED, num)));
    return clamped === 1 ? null : clamped;
  }

  function sanitizeCaptions(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const color =
      typeof src.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(src.color)
        ? src.color
        : DEFAULT_CAPTIONS.color;
    const bg = VALID_BG_MODES.has(src.bg) ? src.bg : DEFAULT_CAPTIONS.bg;
    const font = Object.prototype.hasOwnProperty.call(FONT_MAP, src.font)
      ? src.font
      : DEFAULT_CAPTIONS.font;

    return {
      size: Math.round(clampNumber(src.size, 12, 40, DEFAULT_CAPTIONS.size)),
      offset: Math.round(clampNumber(src.offset, 0, 160, DEFAULT_CAPTIONS.offset)),
      color,
      bg,
      opacity: Math.round(clampNumber(src.opacity, 0, 100, DEFAULT_CAPTIONS.opacity)),
      font,
      bold: Boolean(src.bold),
    };
  }

  function sanitizeVideoFilter(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      brightness: Math.round(clampNumber(src.brightness, 50, 180, DEFAULT_VIDEO_FILTER.brightness)),
      contrast: Math.round(clampNumber(src.contrast, 50, 200, DEFAULT_VIDEO_FILTER.contrast)),
      saturate: Math.round(clampNumber(src.saturate, 0, 200, DEFAULT_VIDEO_FILTER.saturate)),
      sepia: Math.round(clampNumber(src.sepia, 0, 80, DEFAULT_VIDEO_FILTER.sepia)),
      invert: Boolean(src.invert),
      grayscale: Boolean(src.grayscale),
    };
  }

  function isDefaultVideoFilter(f) {
    return (
      f.brightness === 100 &&
      f.contrast === 100 &&
      f.saturate === 100 &&
      f.sepia === 0 &&
      !f.invert &&
      !f.grayscale
    );
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
  }

  async function safeStorageGet(keys) {
    try {
      return await api.storage.local.get(keys);
    } catch {
      return {};
    }
  }

  async function safeStorageSet(items) {
    try {
      await api.storage.local.set(items);
    } catch {
      // Extension context may be invalidated after reload
    }
  }

  function getVideos() {
    const playerVideos = Array.from(
      document.querySelectorAll('[data-purpose="video-player"] video')
    );
    if (playerVideos.length > 0) {
      return { primary: playerVideos[0], all: playerVideos };
    }

    const lectureVideos = Array.from(document.querySelectorAll('video[id^="lecture-"]'));
    if (lectureVideos.length > 0) {
      return { primary: lectureVideos[0], all: lectureVideos };
    }

    const activeVideos = Array.from(document.querySelectorAll('video')).filter(
      (v) => v.readyState > 0 || v.offsetWidth > 0
    );
    return { primary: activeVideos[0] || null, all: activeVideos };
  }

  function canFightback(video) {
    if (!video) return false;
    const now = Date.now();
    const entry = fightbackTracker.get(video);
    if (!entry || now - entry.windowStart > FIGHTBACK_WINDOW_MS) {
      fightbackTracker.set(video, { count: 1, windowStart: now });
      return true;
    }
    if (entry.count >= MAX_FIGHTBACK_ATTEMPTS) {
      return false;
    }
    entry.count += 1;
    return true;
  }

  function resetAllFightbackTrackers() {
    const { all } = getVideos();
    for (const v of all) {
      fightbackTracker.delete(v);
    }
  }

  function setVideoRate(video, rate) {
    if (!video || !Number.isFinite(rate)) return;
    if (Math.abs(video.playbackRate - rate) < 0.001) return;
    isApplyingSpeed = true;
    try {
      video.playbackRate = rate;
    } finally {
      isApplyingSpeed = false;
    }
  }

  function applySpeedToAll(rate) {
    const { all } = getVideos();
    for (const v of all) {
      setVideoRate(v, rate);
    }
  }

  function applySpeedWithRetry(expectedDesired) {
    const targetRate = expectedDesired ?? 1.0;
    applySpeedToAll(targetRate);
    for (const delay of [80, 250]) {
      setTimeout(() => {
        if (desiredSpeed === expectedDesired) {
          applySpeedToAll(targetRate);
        }
      }, delay);
    }
  }

  function upsertStyleTag(id, cssText) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    }
    if (el.textContent !== cssText) {
      el.textContent = cssText;
    }
  }

  function applyVideoFilterCss() {
    if (isDefaultVideoFilter(videoFilter)) {
      document.getElementById(FILTER_STYLE_ID)?.remove();
      return;
    }

    const parts = [];
    if (videoFilter.brightness !== 100) parts.push(`brightness(${videoFilter.brightness}%)`);
    if (videoFilter.contrast !== 100) parts.push(`contrast(${videoFilter.contrast}%)`);
    if (videoFilter.saturate !== 100) parts.push(`saturate(${videoFilter.saturate}%)`);
    if (videoFilter.sepia !== 0) parts.push(`sepia(${videoFilter.sepia}%)`);
    if (videoFilter.grayscale) parts.push('grayscale(1)');
    if (videoFilter.invert) parts.push('invert(1)');

    const css = [
      '[data-purpose="video-player"] video,',
      'video[id^="lecture-"],',
      'video[data-udemy-turbo-video="true"] {',
      `  filter: ${parts.join(' ')} !important;`,
      '}',
    ].join('\n');

    upsertStyleTag(FILTER_STYLE_ID, css);
  }

  function applyCaptionsCss() {
    if (!captionsEnabled || !captionOpts) {
      document.getElementById(CAPTION_STYLE_ID)?.remove();
      return;
    }

    const opts = sanitizeCaptions(captionOpts);
    const alpha = round2(opts.opacity / 100);
    const fontFamily = FONT_MAP[opts.font];
    const fontWeight = opts.bold ? '700' : '400';

    let backdropCss = '';
    if (opts.bg === 'solid') {
      const shadow =
        alpha < 0.45
          ? '0 2px 6px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,1)'
          : 'none';
      backdropCss = [
        `background: rgba(10, 11, 15, ${alpha}) !important;`,
        'border-radius: 6px !important;',
        'padding: 3px 10px !important;',
        `text-shadow: ${shadow} !important;`,
      ].join('\n  ');
    } else if (opts.bg === 'pill') {
      backdropCss = [
        `background: rgba(14, 15, 19, ${alpha}) !important;`,
        'border-radius: 999px !important;',
        'padding: 3px 14px !important;',
        'text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85) !important;',
      ].join('\n  ');
    } else if (opts.bg === 'light') {
      backdropCss = [
        `background: rgba(255, 255, 255, ${alpha}) !important;`,
        'border-radius: 6px !important;',
        'padding: 3px 10px !important;',
        'text-shadow: none !important;',
      ].join('\n  ');
    } else if (opts.bg === 'shadow') {
      backdropCss = [
        'background: transparent !important;',
        'background-color: transparent !important;',
        'box-shadow: none !important;',
        'padding: 0 !important;',
        'text-shadow: 0 2px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 1), 0 1px 2px rgba(0, 0, 0, 0.95) !important;',
      ].join('\n  ');
    } else {
      backdropCss = [
        'background: transparent !important;',
        'background-color: transparent !important;',
        'box-shadow: none !important;',
        'padding: 0 !important;',
        'text-shadow: none !important;',
      ].join('\n  ');
    }

    const wrapperReset =
      opts.bg === 'shadow' || opts.bg === 'none'
        ? [
            '[class*="captions-display--captions-container"],',
            '[data-purpose="captions-cue-text"] > * {',
            '  background: transparent !important;',
            '  background-color: transparent !important;',
            '  box-shadow: none !important;',
            '}',
          ].join('\n')
        : '';

    const cueTextRules = [`  ${backdropCss}`];
    if (opts.offset > 0) {
      cueTextRules.push('  display: inline-block !important;');
      cueTextRules.push(`  transform: translateY(-${opts.offset}px) !important;`);
    }

    const css = [
      '[data-purpose="captions-cue-text"],',
      '[data-purpose="captions-cue"],',
      '[class*="captions-display--captions-cue-text"] {',
      `  font-size: ${opts.size}px !important;`,
      `  color: ${opts.color} !important;`,
      `  font-family: ${fontFamily} !important;`,
      `  font-weight: ${fontWeight} !important;`,
      '}',
      '[data-purpose="captions-cue-text"],',
      '[class*="captions-display--captions-cue-text"] {',
      ...cueTextRules,
      '}',
      wrapperReset,
    ]
      .filter(Boolean)
      .join('\n');

    upsertStyleTag(CAPTION_STYLE_ID, css);
  }

  function showOsd(text) {
    if (!text) return;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const host = fsEl && fsEl.tagName !== 'VIDEO'
      ? fsEl
      : (document.body || document.documentElement);
    if (!host) return;

    if (osdFadeTimer) {
      clearTimeout(osdFadeTimer);
      osdFadeTimer = null;
    }
    if (osdRemoveTimer) {
      clearTimeout(osdRemoveTimer);
      osdRemoveTimer = null;
    }

    document.getElementById(OSD_ID)?.remove();

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const osd = document.createElement('div');
    osd.id = OSD_ID;
    osd.textContent = String(text);
    Object.assign(osd.style, {
      position: 'fixed',
      top: '20px',
      right: '24px',
      zIndex: '2147483647',
      background: 'rgba(14, 15, 19, 0.94)',
      color: '#f4f4f7',
      border: '1px solid rgba(167, 139, 250, 0.55)',
      padding: '7px 14px',
      borderRadius: '999px',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      fontSize: '13px',
      fontWeight: '600',
      letterSpacing: '0.02em',
      lineHeight: '1.2',
      colorScheme: 'dark',
      textTransform: 'none',
      whiteSpace: 'nowrap',
      boxSizing: 'border-box',
      pointerEvents: 'none',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.5)',
      opacity: '1',
      transition: reduceMotion ? 'none' : 'opacity 0.24s ease',
    });

    host.appendChild(osd);

    osdFadeTimer = setTimeout(() => {
      osd.style.opacity = '0';
      osdFadeTimer = null;
    }, 700);

    osdRemoveTimer = setTimeout(() => {
      osd.remove();
      osdRemoveTimer = null;
    }, 980);
  }

  function handleTimeUpdate() {
    if (!observedVideo) return;
    if (loop.a != null && loop.b != null && loop.b > loop.a) {
      if (observedVideo.currentTime >= loop.b) {
        observedVideo.currentTime = loop.a;
      }
    }
  }

  function handleEnterPip() {
    pipActive = true;
  }

  function handleLeavePip() {
    pipActive = false;
  }

  function attachVideo(video) {
    if (observedVideo === video) return;
    if (observedVideo) {
      observedVideo.removeEventListener('timeupdate', handleTimeUpdate);
      observedVideo.removeEventListener('enterpictureinpicture', handleEnterPip);
      observedVideo.removeEventListener('leavepictureinpicture', handleLeavePip);
      observedVideo.removeAttribute('data-udemy-turbo-video');
      loop = { a: null, b: null };
    }
    observedVideo = video || null;
    if (observedVideo) {
      observedVideo.setAttribute('data-udemy-turbo-video', 'true');
      observedVideo.addEventListener('timeupdate', handleTimeUpdate);
      observedVideo.addEventListener('enterpictureinpicture', handleEnterPip);
      observedVideo.addEventListener('leavepictureinpicture', handleLeavePip);
      if (desiredSpeed !== null) {
        setVideoRate(observedVideo, desiredSpeed);
      }
    }
    pipActive = Boolean(document.pictureInPictureElement);
  }

  function nodeHasVideo(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return node.tagName === 'VIDEO' || Boolean(node.querySelector && node.querySelector('video'));
  }

  function onMutations(mutations) {
    if (location.href !== lastUrl) {
      scheduleSync();
      return;
    }

    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (nodeHasVideo(node)) {
          scheduleSync();
          return;
        }
      }
      for (const node of mutation.removedNodes) {
        if (nodeHasVideo(node)) {
          scheduleSync();
          return;
        }
      }
    }
  }

  function runSync() {
    syncScheduled = false;
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      loop = { a: null, b: null };
    }

    const { primary } = getVideos();
    attachVideo(primary);

    if (desiredSpeed !== null && primary) {
      setVideoRate(primary, desiredSpeed);
    }
  }

  function scheduleSync() {
    if (syncScheduled) return;
    syncScheduled = true;
    requestAnimationFrame(runSync);
  }

  function onMediaEvent(e) {
    if (desiredSpeed === null || isApplyingSpeed) return;
    const target = e.target;
    if (!target || target.tagName !== 'VIDEO') return;

    if (e.type === 'ratechange') {
      if (Math.abs(target.playbackRate - desiredSpeed) >= 0.001 && canFightback(target)) {
        setVideoRate(target, desiredSpeed);
      }
      return;
    }

    if (!canFightback(target)) return;
    setVideoRate(target, desiredSpeed);
    const expected = desiredSpeed;
    setTimeout(() => {
      if (!target.isConnected) return;
      if (
        desiredSpeed === expected &&
        Math.abs(target.playbackRate - expected) >= 0.001 &&
        canFightback(target)
      ) {
        setVideoRate(target, expected);
      }
    }, 200);
  }

  async function notifyBadge(speed) {
    try {
      await api.runtime.sendMessage({ type: 'UPDATE_BADGE', speed });
    } catch {
      // Background worker may be waking or context invalidated
    }
  }

  async function handleMessage(message) {
    await initPromise;

    if (!message || typeof message.type !== 'string') {
      return { ok: false, error: 'Invalid message' };
    }

    const { primary } = getVideos();
    attachVideo(primary);

    switch (message.type) {
      case 'GET_STATE': {
        const pipEnabled = Boolean(document.pictureInPictureEnabled);
        const canExitPip = typeof document.exitPictureInPicture === 'function';
        const canEnterPip = Boolean(
          primary && typeof primary.requestPictureInPicture === 'function'
        );
        const pipSupported =
          pipEnabled && (primary ? canEnterPip || canExitPip : canExitPip);
        return {
          ok: true,
          hasVideo: Boolean(primary),
          speed: primary ? round2(primary.playbackRate) : desiredSpeed ?? 1.0,
          desiredSpeed,
          currentTime: primary ? primary.currentTime : 0,
          duration: primary && Number.isFinite(primary.duration) ? primary.duration : 0,
          paused: primary ? primary.paused : true,
          pipSupported,
          pipEnabled,
          pipActive: Boolean(document.pictureInPictureElement),
          loop: { a: loop.a, b: loop.b },
          videoFilter: { ...videoFilter },
          captionsEnabled,
          captions: { ...captionOpts },
        };
      }

      case 'SET_SPEED': {
        desiredSpeed = normalizeSpeed(message.speed);
        await safeStorageSet({ speed: desiredSpeed });

        if (!primary) {
          return { ok: true, hasVideo: false, speed: desiredSpeed };
        }

        resetAllFightbackTrackers();
        applySpeedWithRetry(desiredSpeed);
        await notifyBadge(desiredSpeed);
        if (message.showOsd === true) {
          showOsd(`${(desiredSpeed ?? 1.0).toFixed(2)}x`);
        }
        return { ok: true, hasVideo: true, speed: desiredSpeed };
      }

      case 'STEP_SPEED': {
        const delta = Number(message.delta) || 0;
        const baseRate = desiredSpeed ?? (primary ? Number(primary.playbackRate) || 1.0 : 1.0);
        const rawNext = delta === 0 ? 1.0 : baseRate + delta;
        desiredSpeed = normalizeSpeed(rawNext);
        await safeStorageSet({ speed: desiredSpeed });

        if (!primary) {
          return { ok: true, hasVideo: false, speed: desiredSpeed };
        }

        resetAllFightbackTrackers();
        applySpeedWithRetry(desiredSpeed);
        await notifyBadge(desiredSpeed);
        showOsd(`${(desiredSpeed ?? 1.0).toFixed(2)}x`);
        return { ok: true, hasVideo: true, speed: desiredSpeed };
      }

      case 'SEEK_BY': {
        if (!primary) {
          return { ok: true, hasVideo: false };
        }
        if (primary.readyState < 1) {
          return {
            ok: false,
            hasVideo: true,
            error: 'Wait for video to load before seeking.',
          };
        }

        const seconds = Number(message.seconds ?? message.delta) || 0;
        const maxTime = Number.isFinite(primary.duration) ? primary.duration : Infinity;
        const nextTime = Math.min(maxTime, Math.max(0, primary.currentTime + seconds));
        try {
          primary.currentTime = nextTime;
        } catch {
          return {
            ok: false,
            hasVideo: true,
            error: 'Wait for video to load before seeking.',
          };
        }
        if (seconds !== 0) {
          showOsd(`${seconds > 0 ? '+' : ''}${seconds}s`);
        }
        return {
          ok: true,
          hasVideo: true,
          currentTime: primary.currentTime,
          duration: Number.isFinite(primary.duration) ? primary.duration : 0,
        };
      }

      case 'TOGGLE_PIP': {
        const pipEnabled = Boolean(document.pictureInPictureEnabled);
        const canExitPip = typeof document.exitPictureInPicture === 'function';
        const canEnterPip = Boolean(
          primary && typeof primary.requestPictureInPicture === 'function'
        );
        const pipSupported = pipEnabled && (primary ? canEnterPip || canExitPip : canExitPip);

        if (!primary) {
          return {
            ok: true,
            hasVideo: false,
            pipSupported,
            pipEnabled,
            pipActive: Boolean(document.pictureInPictureElement),
          };
        }
        if (!pipEnabled || (!document.pictureInPictureElement && !canEnterPip)) {
          const error =
            'Use the browser’s built-in video PiP button (e.g. Firefox) or enable PiP in browser settings.';
          showOsd('PiP unavailable');
          return {
            ok: false,
            hasVideo: true,
            pipSupported: false,
            pipEnabled,
            pipActive: Boolean(document.pictureInPictureElement),
            error,
          };
        }

        try {
          if (document.pictureInPictureElement) {
            if (!canExitPip) {
              return {
                ok: false,
                hasVideo: true,
                pipSupported: false,
                pipEnabled,
                pipActive: true,
                error: 'Unable to exit Picture-in-Picture in this browser.',
              };
            }
            await document.exitPictureInPicture();
            pipActive = false;
            showOsd('PiP Off');
            return {
              ok: true,
              hasVideo: true,
              pipSupported: true,
              pipEnabled: true,
              pipActive: false,
            };
          }

          if (primary.readyState < 1) {
            showOsd('Load video first');
            return {
              ok: false,
              hasVideo: true,
              pipSupported: true,
              pipEnabled: true,
              pipActive: false,
              error: 'Wait for video to load or press play before using PiP.',
            };
          }

          primary.disablePictureInPicture = false;
          await primary.requestPictureInPicture();
          pipActive = true;
          showOsd('PiP On');
          return {
            ok: true,
            hasVideo: true,
            pipSupported: true,
            pipEnabled: true,
            pipActive: true,
          };
        } catch (err) {
          pipActive = Boolean(document.pictureInPictureElement);
          const error =
            err?.name === 'NotAllowedError'
              ? 'Click the video once or use the browser PiP button.'
              : err?.message || 'Unable to toggle Picture-in-Picture.';
          showOsd(err?.name === 'NotAllowedError' ? 'Click video for PiP' : 'PiP error');
          return {
            ok: false,
            hasVideo: true,
            pipSupported,
            pipEnabled,
            pipActive,
            error,
          };
        }
      }

      case 'LOOP_ACTION': {
        if (!primary) {
          return { ok: true, hasVideo: false, loop: { a: null, b: null } };
        }

        const action = message.action;
        if (action === 'setA' || action === 'set-a') {
          loop.a = primary.currentTime;
          if (loop.b != null && loop.b <= loop.a) {
            loop.b = null;
          }
          showOsd(`A: ${formatTime(loop.a)}`);
        } else if (action === 'setB' || action === 'set-b') {
          if (loop.a == null && primary.currentTime <= 0) {
            return {
              ok: false,
              hasVideo: true,
              error: 'Advance the video before setting point B.',
              loop: { a: loop.a, b: loop.b },
            };
          }
          if (loop.a != null && primary.currentTime <= loop.a) {
            return {
              ok: false,
              hasVideo: true,
              error: 'Loop point B must be after point A.',
              loop: { a: loop.a, b: loop.b },
            };
          }
          if (loop.a == null) {
            loop.a = 0;
          }
          loop.b = primary.currentTime;
          showOsd(`B: ${formatTime(loop.b)}`);
        } else if (action === 'clear') {
          loop = { a: null, b: null };
          showOsd('Loop Cleared');
        }

        return {
          ok: true,
          hasVideo: true,
          loop: { a: loop.a, b: loop.b },
          currentTime: primary.currentTime,
        };
      }

      case 'SHOW_OSD': {
        showOsd(message.text);
        return { ok: true };
      }

      case 'TOGGLE_CONTRAST_FILTER': {
        if (isDefaultVideoFilter(videoFilter)) {
          videoFilter = { ...HIGH_CONTRAST_FILTER };
          showOsd('High Contrast');
        } else {
          videoFilter = { ...DEFAULT_VIDEO_FILTER };
          showOsd('Video Normal');
        }
        applyVideoFilterCss();
        await safeStorageSet({ videoFilter });
        return {
          ok: true,
          hasVideo: Boolean(primary),
          videoFilter: { ...videoFilter },
        };
      }

      default:
        return { ok: false, error: `Unknown message type: ${message.type}` };
    }
  }

  document.addEventListener('loadedmetadata', onMediaEvent, true);
  document.addEventListener('play', onMediaEvent, true);
  document.addEventListener('ratechange', onMediaEvent, true);

  window.addEventListener('popstate', scheduleSync);
  window.addEventListener('hashchange', scheduleSync);

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    (async () => {
      try {
        const result = await handleMessage(message);
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'Content script error' });
      }
    })();
    return true;
  });

  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;

    if (Object.prototype.hasOwnProperty.call(changes, 'speed')) {
      desiredSpeed = normalizeSpeed(changes.speed.newValue);
      resetAllFightbackTrackers();
      applySpeedWithRetry(desiredSpeed);
    }

    if (
      Object.prototype.hasOwnProperty.call(changes, 'captionsEnabled') ||
      Object.prototype.hasOwnProperty.call(changes, 'captions')
    ) {
      if (Object.prototype.hasOwnProperty.call(changes, 'captionsEnabled')) {
        captionsEnabled = Boolean(changes.captionsEnabled.newValue);
      }
      if (Object.prototype.hasOwnProperty.call(changes, 'captions')) {
        captionOpts = sanitizeCaptions(changes.captions.newValue);
      }
      applyCaptionsCss();
    }

    if (Object.prototype.hasOwnProperty.call(changes, 'videoFilter')) {
      videoFilter = sanitizeVideoFilter(changes.videoFilter.newValue);
      applyVideoFilterCss();
    }
  });

  async function init() {
    const stored = await safeStorageGet([
      'speed',
      'captionsEnabled',
      'captions',
      'videoFilter',
    ]);

    desiredSpeed = normalizeSpeed(stored.speed);
    captionsEnabled =
      stored.captionsEnabled === undefined ? true : Boolean(stored.captionsEnabled);
    captionOpts = sanitizeCaptions(stored.captions);
    videoFilter = sanitizeVideoFilter(stored.videoFilter);

    applyCaptionsCss();
    applyVideoFilterCss();

    const { primary } = getVideos();
    attachVideo(primary);
    if (desiredSpeed !== null && primary) {
      applySpeedWithRetry(desiredSpeed);
    }

    if (document.documentElement) {
      const observer = new MutationObserver(onMutations);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    }
  }

  const initPromise = init();
})();
