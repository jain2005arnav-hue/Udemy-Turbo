function drawToolbarIcon() {
  const sizes = [16, 32];
  const imageData = {};

  for (const size of sizes) {
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Dark rounded background
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, size * 0.22);
    ctx.fill();

    // Bright cyan lightning bolt so the icon is never greyed out
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(size * 0.56, size * 0.14);
    ctx.lineTo(size * 0.24, size * 0.54);
    ctx.lineTo(size * 0.48, size * 0.54);
    ctx.lineTo(size * 0.42, size * 0.86);
    ctx.lineTo(size * 0.76, size * 0.46);
    ctx.lineTo(size * 0.52, size * 0.46);
    ctx.closePath();
    ctx.fill();

    imageData[size] = ctx.getImageData(0, 0, size, size);
  }

  chrome.action.setIcon({ imageData });
}

chrome.runtime.onInstalled.addListener(drawToolbarIcon);
chrome.runtime.onStartup.addListener(drawToolbarIcon);