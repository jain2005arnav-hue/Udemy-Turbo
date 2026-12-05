const PRESETS_KEY = 'udemy_turbo_presets_v3';
const defaultPresets = [1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 3.0];

let presets = JSON.parse(localStorage.getItem(PRESETS_KEY)) || defaultPresets;
let currentSpeed = 1.0;

const presetsEl = document.getElementById('presets');
const speedDisplay = document.getElementById('currentSpeed');
const speedInput = document.getElementById('speedInput');
const errorMsg = document.getElementById('errorMsg');

function savePresets() {
  presets = [...new Set(presets)].sort((a, b) => a - b);
  localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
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

  // Register lecture-switch listeners once upon first manual activation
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

  // Apply immediately + outlast Udemy's synchronous ratechange reset on click 1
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

function render() {
  speedDisplay.textContent = `${Number(currentSpeed).toFixed(2)}x`;
  presetsEl.innerHTML = '';

  presets.forEach((speed) => {
    const chip = document.createElement('div');
    chip.className = 'chip' + (Math.abs(speed - currentSpeed) < 0.01 ? ' active' : '');

    // Whole pill is now clickable, not just the inner text
    chip.addEventListener('click', async () => {
      const updated = await runInUdemyTab(setPageSpeed, [speed]);
      if (updated !== null) {
        currentSpeed = updated;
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

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const val = parseFloat(speedInput.value);
  if (isNaN(val) || val < 0.25 || val > 4.0) return;

  const rounded = Math.round(val * 100) / 100;
  presets.push(rounded);
  savePresets();
  speedInput.value = '';

  const updated = await runInUdemyTab(setPageSpeed, [rounded]);
  if (updated !== null) currentSpeed = updated;
  render();
});

document.getElementById('resetBtn').addEventListener('click', async () => {
  const updated = await runInUdemyTab(setPageSpeed, [null]);
  if (updated !== null) {
    currentSpeed = updated;
    render();
  }
});

(async () => {
  const speed = await runInUdemyTab(getPageSpeed);
  if (speed !== null) currentSpeed = speed;
  render();
})();