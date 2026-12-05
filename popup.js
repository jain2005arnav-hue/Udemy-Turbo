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

// Runs inside the Udemy tab ONLY after you click a speed in the popup
function setPageSpeed(targetSpeed) {
  const getVideo = () =>
    document.querySelector('video[id^="lecture-"]') || document.querySelector('video');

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

  const video = getVideo();
  if (!video) return 1.0;

  video.playbackRate = targetSpeed === null ? 1.0 : targetSpeed;
  return video.playbackRate;
}

function getPageSpeed() {
  const video =
    document.querySelector('video[id^="lecture-"]') || document.querySelector('video');
  return video ? video.playbackRate : 1.0;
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

    const label = document.createElement('span');
    label.textContent = `${speed}x`;
    label.addEventListener('click', async () => {
      const updated = await runInUdemyTab(setPageSpeed, [speed]);
      if (updated !== null) {
        currentSpeed = updated;
        render();
      }
    });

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