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