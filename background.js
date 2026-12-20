function drawToolbarIcon() {
  const sizes = [16, 32, 48, 128];
  const imageData = {};

  for (const size of sizes) {
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const pad = size * 0.04;
    const box = size - pad * 2;
    const radius = size * 0.24;

    // 1. Obsidian squircle base with subtle vertical depth
    const bgGrad = ctx.createLinearGradient(0, pad, 0, size - pad);
    bgGrad.addColorStop(0, '#1c1f2a');
    bgGrad.addColorStop(1, '#0b0c10');

    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(pad, pad, box, box, radius);
    ctx.fill();

    // 2. Ambient violet core glow behind the glyph
    const glow = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.05,
      size * 0.5,
      size * 0.5,
      size * 0.45
    );
    glow.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
    glow.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = glow;
    ctx.fill();

    // 3. Top-lit specular rim border so it pops on dark Chrome themes
    ctx.lineWidth = Math.max(1, size * 0.03);
    const rimGrad = ctx.createLinearGradient(0, pad, 0, size - pad);
    rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    rimGrad.addColorStop(1, 'rgba(167, 139, 250, 0.12)');
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    // 4. Kinetic Double-Chevron Play Mark (optically centered)
    const glyphGrad = ctx.createLinearGradient(size * 0.25, size * 0.25, size * 0.8, size * 0.75);
    glyphGrad.addColorStop(0, '#ddd6fe'); // Soft lavender highlight
    glyphGrad.addColorStop(0.5, '#a78bfa'); // Primary soft violet
    glyphGrad.addColorStop(1, '#7c3aed'); // Deep electric purple

    ctx.fillStyle = glyphGrad;
    ctx.lineJoin = 'round';

    const drawChevron = (offsetX, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(size * (0.28 + offsetX), size * 0.28);
      ctx.lineTo(size * (0.54 + offsetX), size * 0.5);
      ctx.lineTo(size * (0.28 + offsetX), size * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Trailing ghost chevron + leading primary chevron
    drawChevron(0.0, 0.55);
    drawChevron(0.22, 1.0);

    imageData[size] = ctx.getImageData(0, 0, size, size);
  }

  chrome.action.setIcon({ imageData });
}

chrome.runtime.onInstalled.addListener(drawToolbarIcon);
chrome.runtime.onStartup.addListener(drawToolbarIcon);

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id || !tab.url || !tab.url.includes('udemy.com')) return;

  const delta =
    command === 'speed-up' ? 0.25 :
    command === 'speed-down' ? -0.25 :
    0; // speed-reset

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [delta],
      func: (step) => {
        const getActiveVideos = () => {
          const lectureVideos = Array.from(document.querySelectorAll('video[id^="lecture-"]'));
          if (lectureVideos.length > 0) return lectureVideos;
          return Array.from(document.querySelectorAll('video')).filter(
            (v) => v.readyState > 0 || v.offsetWidth > 0
          );
        };

        const videos = getActiveVideos();
        if (videos.length === 0) return null;

        const baseRate = Number(window.__udemyTurboSpeed ?? videos[0].playbackRate) || 1.0;
        const nextRate = step === 0
          ? 1.0
          : Math.min(4.0, Math.max(0.25, Math.round((baseRate + step) * 100) / 100));

        window.__udemyTurboSpeed = step === 0 ? null : nextRate;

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

        const apply = () => getActiveVideos().forEach((v) => { v.playbackRate = nextRate; });
        apply();
        [80, 250].forEach((delay) => {
          setTimeout(() => {
            const expected = step === 0 ? null : nextRate;
            if (window.__udemyTurboSpeed === expected) apply();
          }, delay);
        });

        // Fullscreen-safe OSD toast
        const id = 'udemy-turbo-osd';
        document.getElementById(id)?.remove();
        const osd = document.createElement('div');
        osd.id = id;
        osd.textContent = `${nextRate.toFixed(2)}x`;
        Object.assign(osd.style, {
          position: 'fixed',
          top: '20px',
          right: '24px',
          zIndex: '2147483647',
          background: 'rgba(14, 15, 19, 0.92)',
          color: '#a78bfa',
          border: '1px solid rgba(167, 139, 250, 0.35)',
          padding: '6px 14px',
          borderRadius: '999px',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: '13.5px',
          fontWeight: '600',
          pointerEvents: 'none',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.45)',
          transition: 'opacity 0.22s ease'
        });

        (document.fullscreenElement || document.body).appendChild(osd);
        setTimeout(() => { osd.style.opacity = '0'; }, 600);
        setTimeout(() => { osd.remove(); }, 880);

        return nextRate;
      }
    });

    if (result !== null && result !== undefined) {
      chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#7c3aed' });
      chrome.action.setBadgeText({
        tabId: tab.id,
        text: result === 1.0 ? '' : String(result)
      });
    }
  } catch {
    // Ignore tabs where scripting isn't allowed
  }
});