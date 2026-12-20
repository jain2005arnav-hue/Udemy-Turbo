const PRESETS_KEY = 'udemy_turbo_presets_v3';
const CAPTIONS_KEY = 'udemy_turbo_captions_v1';
const defaultPresets = [1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 3.0];
const defaultCaptions = {
  size: 22,
  offset: 0,
  color: '#ffffff',
  bg: 'pill',
  bold: false
};

let presets = JSON.parse(localStorage.getItem(PRESETS_KEY)) || defaultPresets;
let captionOpts = {
  ...defaultCaptions,
  ...(JSON.parse(localStorage.getItem(CAPTIONS_KEY)) || {})
};
let currentSpeed = 1.0;

const presetsEl = document.getElementById('presets');
const speedDisplay = document.getElementById('currentSpeed');
const speedInput = document.getElementById('speedInput');
const errorMsg = document.getElementById('errorMsg');

const capSize = document.getElementById('capSize');
const capSizeVal = document.getElementById('capSizeVal');
const capOffset = document.getElementById('capOffset');
const capOffsetVal = document.getElementById('capOffsetVal');
const capColors = document.getElementById('capColors');
const capBg = document.getElementById('capBg');
const capBold = document.getElementById('capBold');
const capResetBtn = document.getElementById('capResetBtn');

function savePresets() {
  presets = [...new Set(presets)].sort((a, b) => a - b);
  localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
}

function saveCaptions() {
  localStorage.setItem(CAPTIONS_KEY, JSON.stringify(captionOpts));
}

// Runs inside the active Udemy tab on click
function setPageSpeed(targetSpeed) {
  const getActiveVideos = () => {
    const lectureVideos = Array.from(document.querySelectorAll('video[id^="lecture-"]'));
    if (lectureVideos.length > 0) return lectureVideos;
    return Array.from(document.querySelectorAll('video')).filter((v) => v.readyState > 0 || v.offsetWidth > 0);
  };

  const applyToAll = (speed) => {
    const rate = speed === null ? 1.0 : speed;
    const videos = getActiveVideos();
    videos.forEach((v) => {
      v.playbackRate = rate;
    });
    return videos[0] ? videos[0].playbackRate : rate;
  };

  window.__udemyTurboSpeed = targetSpeed;

  if (!window.__udemyTurboInitialized) {
    window.__udemyTurboInitialized = true;
    ['loadedmetadata', 'play'].forEach((evt) => {
      document.addEventListener(
        evt,
        (e) => {
          if (window.__udemyTurboSpeed == null) return;
          if (e.target && e.target.tagName === 'VIDEO') {
            e.target.playbackRate = window.__udemyTurboSpeed;
            setTimeout(() => {
              if (window.__udemyTurboSpeed != null) {
                e.target.playbackRate = window.__udemyTurboSpeed;
              }
            }, 250);
          }
        },
        true
      );
    });
  }

  const applied = applyToAll(targetSpeed);
  [80, 250].forEach((delay) => {
    setTimeout(() => {
      if (window.__udemyTurboSpeed === targetSpeed) {
        applyToAll(targetSpeed);
      }
    }, delay);
  });

  return applied;
}

function getPageSpeed() {
  const video =
    document.querySelector('video[id^="lecture-"]') ||
    Array.from(document.querySelectorAll('video')).find((v) => v.readyState > 0 || v.offsetWidth > 0);
  const rate = video ? Number(video.playbackRate) : 1.0;
  return Number.isFinite(rate) && rate >= 0.25 && rate <= 4.0 ? rate : 1.0;
}

function applyCaptionStyle(opts) {
  const styleId = 'udemy-turbo-captions';
  document.getElementById(styleId)?.remove();
  if (!opts) return;

  const isTransparent = opts.bg === 'shadow' || opts.bg === 'none';

  const bgCss =
    opts.bg === 'none'
      ? 'background: transparent !important; background-color: transparent !important; box-shadow: none !important; text-shadow: none !important;'
      : opts.bg === 'shadow'
      ? 'background: transparent !important; background-color: transparent !important; box-shadow: none !important; text-shadow: 0 2px 6px rgba(0, 0, 0, 0.95), 0 0 3px rgba(0, 0, 0, 1) !important;'
      : opts.bg === 'solid'
      ? 'background: rgba(10, 11, 15, 0.92) !important; text-shadow: none !important;'
      : 'background: rgba(14, 15, 19, 0.62) !important; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85) !important;';

  const wrapperReset = isTransparent
    ? `
      [class*="captions-display--captions-container"],
      [class*="captions-display--captions-cue-text"],
      [data-purpose="captions-cue-text"] > * {
        background: transparent !important;
        background-color: transparent !important;
        box-shadow: none !important;
      }
    `
    : '';

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    ${wrapperReset}
    [data-purpose="captions-cue-text"],
    [data-purpose="captions-cue"] {
      font-size: ${opts.size}px !important;
      color: ${opts.color} !important;
      font-weight: ${opts.bold ? 700 : 400} !important;
      border-radius: 6px !important;
      padding: ${isTransparent ? '0' : '2px 10px'} !important;
      ${bgCss}
    }
    [data-purpose="captions-cue-text"] {
      display: inline-block !important;
      transform: translateY(-${opts.offset}px) !important;
    }
  `;
  document.head.appendChild(style);
}

async function runInUdemyTab(func, args = []) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id || !tab.url || !tab.url.includes('udemy.com')) {
    errorMsg.style.display = 'block';
    return null;
  }

  try {
    errorMsg.style.display = 'none';
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func,
      args
    });
    return result;
  } catch {
    errorMsg.style.display = 'block';
    return null;
  }
}

async function updateBadge(rate) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#7c3aed' });
  chrome.action.setBadgeText({ tabId: tab.id, text: rate === 1.0 ? '' : String(rate) });
}

function render() {
  speedDisplay.textContent = `${Number(currentSpeed).toFixed(2)}x`;
  presetsEl.innerHTML = '';

  presets.forEach((speed) => {
    const chip = document.createElement('div');
    chip.className = 'chip' + (Math.abs(speed - currentSpeed) < 0.01 ? ' active' : '');

    chip.addEventListener('click', async () => {
      const updated = await runInUdemyTab(setPageSpeed, [speed]);
      if (updated !== null) {
        currentSpeed = updated;
        updateBadge(updated);
        render();
      }
    });

    const label = document.createElement('span');
    label.textContent = `${speed}x`;

    const remove = document.createElement('span');
    remove.className = 'remove';
    remove.textContent = '×';
    remove.title = 'Remove speed';
    remove.addEventListener('click', (e) => {
      e.stopPropagation();
      presets = presets.filter((p) => p !== speed);
      savePresets();
      render();
    });

    chip.append(label, remove);
    presetsEl.appendChild(chip);
  });
}

function renderCaptionControls() {
  capSize.value = captionOpts.size;
  capSizeVal.textContent = `${captionOpts.size}px`;
  capOffset.value = captionOpts.offset;
  capOffsetVal.textContent = `${captionOpts.offset}px`;
  capBg.value = captionOpts.bg;
  capBold.classList.toggle('active', captionOpts.bold);

  capColors.querySelectorAll('.swatch').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === captionOpts.color);
  });
}

function pushCaptions() {
  saveCaptions();
  renderCaptionControls();
  runInUdemyTab(applyCaptionStyle, [captionOpts]);
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const val = parseFloat(speedInput.value);
  if (isNaN(val) || val < 0.25 || val > 4.0) return;

  const rounded = Math.round(val * 100) / 100;
  presets.push(rounded);
  savePresets();
  speedInput.value = '';

  const updated = await runInUdemyTab(setPageSpeed, [rounded]);
  if (updated !== null) {
    currentSpeed = updated;
    updateBadge(updated);
  }
  render();
});

document.getElementById('resetBtn').addEventListener('click', async () => {
  const updated = await runInUdemyTab(setPageSpeed, [null]);
  if (updated !== null) {
    currentSpeed = updated;
    updateBadge(updated);
    render();
  }
});

capSize.addEventListener('input', () => {
  captionOpts.size = Number(capSize.value);
  pushCaptions();
});

capOffset.addEventListener('input', () => {
  captionOpts.offset = Number(capOffset.value);
  pushCaptions();
});

capColors.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    captionOpts.color = btn.dataset.color;
    pushCaptions();
  });
});

capBg.addEventListener('change', () => {
  captionOpts.bg = capBg.value;
  pushCaptions();
});

capBold.addEventListener('click', () => {
  captionOpts.bold = !captionOpts.bold;
  pushCaptions();
});

capResetBtn.addEventListener('click', () => {
  captionOpts = { ...defaultCaptions };
  saveCaptions();
  renderCaptionControls();
  runInUdemyTab(applyCaptionStyle, [null]);
});

(async () => {
  renderCaptionControls();
  const speed = await runInUdemyTab(getPageSpeed);
  if (speed !== null) currentSpeed = speed;
  render();
})();