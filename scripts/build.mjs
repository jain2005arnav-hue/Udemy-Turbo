import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CHROME_DIR = path.join(DIST_DIR, 'chrome');
const FIREFOX_DIR = path.join(DIST_DIR, 'firefox');
const ICONS_DIR = path.join(ROOT_DIR, 'icons');

const SHARED_STANDALONE_FILES = [
  'background.js',
  'content.js',
  'LICENSE',
];

const EXPECTED_ICONS = [
  'icon-16.png',
  'icon-32.png',
  'icon-48.png',
  'icon-128.png',
];

const FIREFOX_GECKO_ID = 'udemy-turbo-speed@jain2005arnav-hue.github.io';
const FIREFOX_MIN_VERSION = '140.0';
const FIREFOX_ANDROID_MIN_VERSION = '142.0';

const FIREFOX_SETTINGS = {
  gecko: {
    id: FIREFOX_GECKO_ID,
    strict_min_version: FIREFOX_MIN_VERSION,
    data_collection_permissions: {
      required: ['none'],
    },
  },
  gecko_android: {
    strict_min_version: FIREFOX_ANDROID_MIN_VERSION,
  },
};

function assertNonEmptyFile(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing expected file: ${path.relative(ROOT_DIR, filePath)}`);
  }
  const stats = statSync(filePath);
  if (!stats.isFile() || stats.size === 0) {
    throw new Error(`Expected non-empty file: ${path.relative(ROOT_DIR, filePath)}`);
  }
  return stats.size;
}

function copyStandaloneFiles(targetDir, iconFiles) {
  for (const file of SHARED_STANDALONE_FILES) {
    const src = path.join(ROOT_DIR, file);
    const dest = path.join(targetDir, file);
    assertNonEmptyFile(src);
    cpSync(src, dest);
  }

  const targetIconsDir = path.join(targetDir, 'icons');
  mkdirSync(targetIconsDir, { recursive: true });
  for (const icon of iconFiles) {
    const src = path.join(ICONS_DIR, icon);
    assertNonEmptyFile(src);
    cpSync(src, path.join(targetIconsDir, icon));
  }
}

function copyPopupOutput(fromDir, toDir) {
  const popupHtmlSrc = path.join(fromDir, 'popup.html');
  assertNonEmptyFile(popupHtmlSrc);
  cpSync(popupHtmlSrc, path.join(toDir, 'popup.html'));

  const assetsSrc = path.join(fromDir, 'assets');
  if (!existsSync(assetsSrc) || !statSync(assetsSrc).isDirectory()) {
    throw new Error(`Missing Vite popup assets directory: ${path.relative(ROOT_DIR, assetsSrc)}`);
  }
  cpSync(assetsSrc, path.join(toDir, 'assets'), { recursive: true });
}

function buildFirefoxManifest(baseManifest) {
  const manifest = { ...baseManifest };
  delete manifest.minimum_chrome_version;
  manifest.background = {
    scripts: ['background.js'],
  };
  manifest.browser_specific_settings = FIREFOX_SETTINGS;
  return manifest;
}

function isLocalAssetUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#')) return false;
  if (/^(https?:|data:|mailto:|blob:|chrome-extension:|moz-extension:)/i.test(trimmed)) {
    return false;
  }
  return true;
}

function verifyPopupHtmlAndAssets(targetDir, targetName) {
  const popupHtmlPath = path.join(targetDir, 'popup.html');
  assertNonEmptyFile(popupHtmlPath);
  const html = readFileSync(popupHtmlPath, 'utf8');

  // Verify zero inline <script> bodies and every <script> uses an external src
  const scriptTagRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch;
  let scriptCount = 0;
  while ((scriptMatch = scriptTagRegex.exec(html)) !== null) {
    const attrs = scriptMatch[1] ?? '';
    const body = (scriptMatch[2] ?? '').trim();
    if (body.length > 0) {
      throw new Error(`[${targetName}] popup.html contains an inline <script> body`);
    }
    if (!/\bsrc\s*=\s*["'][^"']+["']/i.test(attrs)) {
      throw new Error(`[${targetName}] popup.html contains a <script> tag without a src attribute`);
    }
    scriptCount += 1;
  }

  if (scriptCount === 0) {
    throw new Error(`[${targetName}] popup.html does not reference any <script src="..."> asset`);
  }

  // Extract all local src= and href= asset references and verify each exists and is non-empty
  const attrRegex = /\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  const referencedAssets = new Set();
  let attrMatch;
  while ((attrMatch = attrRegex.exec(html)) !== null) {
    const rawRef = attrMatch[1];
    if (!isLocalAssetUrl(rawRef)) continue;
    const cleanRef = rawRef.split('#')[0].split('?')[0].replace(/^\.\//, '').replace(/^\/+/, '');
    if (!cleanRef) continue;
    const resolved = path.resolve(targetDir, cleanRef);
    const relativeToTarget = path.relative(targetDir, resolved);
    if (relativeToTarget.startsWith('..') || path.isAbsolute(relativeToTarget)) {
      throw new Error(`[${targetName}] popup.html references path outside target directory: ${rawRef}`);
    }
    assertNonEmptyFile(resolved);
    referencedAssets.add(relativeToTarget.replace(/\\/g, '/'));
  }

  const hasJsAsset = [...referencedAssets].some((ref) => ref.endsWith('.js'));
  const hasCssAsset = [...referencedAssets].some((ref) => ref.endsWith('.css'));
  if (!hasJsAsset) {
    throw new Error(`[${targetName}] popup.html is missing a local .js asset reference`);
  }
  if (!hasCssAsset) {
    throw new Error(`[${targetName}] popup.html is missing a local .css asset reference`);
  }

  return [...referencedAssets].sort();
}

function verifyChromeManifest(manifest) {
  if (typeof manifest.background?.service_worker !== 'string' || !manifest.background.service_worker) {
    throw new Error('[chrome] manifest.json must define background.service_worker');
  }
  if ('scripts' in manifest.background) {
    throw new Error('[chrome] manifest.json must not define background.scripts');
  }
  if (manifest.minimum_chrome_version !== '102') {
    throw new Error(`[chrome] manifest.json must preserve minimum_chrome_version: "102" (got ${JSON.stringify(manifest.minimum_chrome_version)})`);
  }
}

function verifyFirefoxManifest(manifest) {
  const scripts = manifest.background?.scripts;
  if (!Array.isArray(scripts) || !scripts.includes('background.js')) {
    throw new Error('[firefox] manifest.json must define background.scripts including "background.js"');
  }
  if ('service_worker' in (manifest.background ?? {})) {
    throw new Error('[firefox] manifest.json must not define background.service_worker');
  }
  if ('minimum_chrome_version' in manifest) {
    throw new Error('[firefox] manifest.json must strip minimum_chrome_version');
  }
  const gecko = manifest.browser_specific_settings?.gecko;
  if (gecko?.id !== FIREFOX_GECKO_ID) {
    throw new Error(`[firefox] manifest.json has unexpected gecko.id: ${JSON.stringify(gecko?.id)}`);
  }
  if (gecko?.strict_min_version !== FIREFOX_MIN_VERSION) {
    throw new Error(`[firefox] manifest.json has unexpected gecko.strict_min_version: ${JSON.stringify(gecko?.strict_min_version)}`);
  }
  const requiredPerms = gecko?.data_collection_permissions?.required;
  if (!Array.isArray(requiredPerms) || requiredPerms.length !== 1 || requiredPerms[0] !== 'none') {
    throw new Error(`[firefox] manifest.json must set data_collection_permissions.required to ["none"] (got ${JSON.stringify(requiredPerms)})`);
  }
  const androidMin = manifest.browser_specific_settings?.gecko_android?.strict_min_version;
  if (androidMin !== FIREFOX_ANDROID_MIN_VERSION) {
    throw new Error(`[firefox] manifest.json has unexpected gecko_android.strict_min_version: ${JSON.stringify(androidMin)}`);
  }
}

function verifyTarget(targetDir, targetName, iconFiles) {
  const manifestPath = path.join(targetDir, 'manifest.json');
  assertNonEmptyFile(manifestPath);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

  if (manifest.manifest_version !== 3) {
    throw new Error(`[${targetName}] manifest.json must have manifest_version: 3`);
  }

  if (targetName === 'chrome') {
    verifyChromeManifest(manifest);
  } else {
    verifyFirefoxManifest(manifest);
  }

  for (const file of SHARED_STANDALONE_FILES) {
    assertNonEmptyFile(path.join(targetDir, file));
  }

  if (manifest.action?.default_popup) {
    assertNonEmptyFile(path.join(targetDir, manifest.action.default_popup));
  }
  for (const cs of manifest.content_scripts ?? []) {
    for (const jsFile of cs.js ?? []) {
      assertNonEmptyFile(path.join(targetDir, jsFile));
    }
    for (const cssFile of cs.css ?? []) {
      assertNonEmptyFile(path.join(targetDir, cssFile));
    }
  }
  for (const iconPath of Object.values(manifest.icons ?? {})) {
    assertNonEmptyFile(path.join(targetDir, iconPath));
  }

  for (const icon of EXPECTED_ICONS) {
    assertNonEmptyFile(path.join(targetDir, 'icons', icon));
  }
  for (const icon of iconFiles) {
    assertNonEmptyFile(path.join(targetDir, 'icons', icon));
  }

  const popupAssets = verifyPopupHtmlAndAssets(targetDir, targetName);
  const builtPopupHtml = readFileSync(path.join(targetDir, 'popup.html'), 'utf8');
  if (/\bon[a-z]+\s*=/i.test(builtPopupHtml)) {
    throw new Error(`[${targetName}] popup.html must not contain inline event handlers`);
  }
  if (/\btype\s*=\s*["']module["']/i.test(builtPopupHtml)) {
    throw new Error(`[${targetName}] popup.html must not use type="module" (use classic IIFE bundle)`);
  }
  if (/\bcrossorigin\b/i.test(builtPopupHtml)) {
    throw new Error(`[${targetName}] popup.html must not include crossorigin attributes`);
  }
  if (/\.tsx?\b/i.test(builtPopupHtml)) {
    throw new Error(`[${targetName}] popup.html must not reference TypeScript source files`);
  }
  const builtJsPath = path.join(targetDir, 'assets', 'popup.js');
  if (existsSync(builtJsPath)) {
    const builtJs = readFileSync(builtJsPath, 'utf8');
    if (/\bprocess\.env\b/.test(builtJs)) {
      throw new Error(`[${targetName}] assets/popup.js contains unreplaced process.env reference`);
    }
    if (/^\s*(?:import|export)\s/m.test(builtJs)) {
      throw new Error(`[${targetName}] assets/popup.js must be a classic IIFE bundle without top-level import/export`);
    }
  }
  const builtCssPath = path.join(targetDir, 'assets', 'popup.css');
  if (existsSync(builtCssPath)) {
    const builtCss = readFileSync(builtCssPath, 'utf8');
    if (/:has\(|color-mix\(|oklch\(|@property\b/.test(builtCss)) {
      throw new Error(`[${targetName}] assets/popup.css contains unsupported modern CSS syntax for Chromium 102+`);
    }
  }

  const uniqueFiles = new Set([
    'manifest.json',
    'popup.html',
    ...popupAssets,
    ...SHARED_STANDALONE_FILES,
    ...iconFiles.map((icon) => `icons/${icon}`),
  ]);

  return {
    manifest,
    fileCount: uniqueFiles.size,
    popupAssets,
  };
}

async function main() {
  const rootManifestPath = path.join(ROOT_DIR, 'manifest.source.json');
  assertNonEmptyFile(rootManifestPath);
  if (!existsSync(ICONS_DIR) || !statSync(ICONS_DIR).isDirectory()) {
    throw new Error('Missing icons/ directory');
  }

  const iconFiles = readdirSync(ICONS_DIR)
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .sort();

  for (const expected of EXPECTED_ICONS) {
    if (!iconFiles.includes(expected)) {
      throw new Error(`Missing required icon in icons/: ${expected}`);
    }
  }

  const rootManifestRaw = readFileSync(rootManifestPath, 'utf8');
  const rootManifest = JSON.parse(rootManifestRaw);

  // 1. Clean dist/ completely and recreate target directories
  rmSync(DIST_DIR, { recursive: true, force: true });
  mkdirSync(CHROME_DIR, { recursive: true });
  mkdirSync(FIREFOX_DIR, { recursive: true });

  // 2. Build Vite popup as classic IIFE bundle into dist/chrome/assets/ (popup.js + popup.css)
  await viteBuild({
    root: ROOT_DIR,
    configFile: path.join(ROOT_DIR, 'vite.config.ts'),
  });

  // 2b. Emit classic (non-module, no crossorigin) popup.html immune to strict module MIME checks
  const builtPopupHtml = [
    '<!DOCTYPE html>',
    '<html lang="en" data-theme="dark">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <meta name="color-scheme" content="dark light" />',
    '  <title>Udemy Turbo Speed</title>',
    '  <link rel="stylesheet" href="./assets/popup.css" />',
    '  <script defer src="./assets/popup.js"></script>',
    '</head>',
    '<body>',
    '  <div id="root"></div>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
  writeFileSync(path.join(CHROME_DIR, 'popup.html'), builtPopupHtml, 'utf8');

  // 3. Copy built popup files into dist/firefox/
  copyPopupOutput(CHROME_DIR, FIREFOX_DIR);

  // 4. Copy shared standalone files verbatim into both targets
  copyStandaloneFiles(CHROME_DIR, iconFiles);
  copyStandaloneFiles(FIREFOX_DIR, iconFiles);

  // 5. Write dist/chrome/manifest.json verbatim
  writeFileSync(path.join(CHROME_DIR, 'manifest.json'), rootManifestRaw, 'utf8');

  // 6. Write derived dist/firefox/manifest.json
  const firefoxManifest = buildFirefoxManifest(rootManifest);
  writeFileSync(
    path.join(FIREFOX_DIR, 'manifest.json'),
    `${JSON.stringify(firefoxManifest, null, 2)}\n`,
    'utf8'
  );

  // 7. Strict post-build verification on both targets
  const chromeResult = verifyTarget(CHROME_DIR, 'chrome', iconFiles);
  const firefoxResult = verifyTarget(FIREFOX_DIR, 'firefox', iconFiles);

  console.log(`Built Udemy Turbo Speed v${chromeResult.manifest.version}:`);
  console.log(
    `  dist/chrome  -> ${chromeResult.fileCount} verified files (${chromeResult.popupAssets.join(', ')}; service_worker, min Chrome ${chromeResult.manifest.minimum_chrome_version})`
  );
  console.log(
    `  dist/firefox -> ${firefoxResult.fileCount} verified files (${firefoxResult.popupAssets.join(', ')}; scripts, gecko ${firefoxResult.manifest.browser_specific_settings.gecko.id}, min ${firefoxResult.manifest.browser_specific_settings.gecko.strict_min_version}, data_collection: ["none"])`
  );
}

main().catch((err) => {
  console.error('Build failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
