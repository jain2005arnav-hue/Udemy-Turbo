import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CHROME_DIR = path.join(DIST_DIR, 'chrome');
const FIREFOX_DIR = path.join(DIST_DIR, 'firefox');

const SHARED_FILES = [
  'background.js',
  'content.js',
  'popup.html',
  'popup.css',
  'popup.js',
  'LICENSE',
];

const ICONS_DIR = path.join(ROOT_DIR, 'icons');

const FIREFOX_SETTINGS = {
  gecko: {
    id: 'udemy-turbo-speed@jain2005arnav-hue.github.io',
    strict_min_version: '140.0',
    data_collection_permissions: {
      required: ['none'],
    },
  },
  gecko_android: {
    strict_min_version: '142.0',
  },
};

function assertExists(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing expected file: ${path.relative(ROOT_DIR, filePath)}`);
  }
}

function copySharedAssets(targetDir, iconFiles) {
  for (const file of SHARED_FILES) {
    const src = path.join(ROOT_DIR, file);
    const dest = path.join(targetDir, file);
    assertExists(src);
    cpSync(src, dest);
  }

  const targetIconsDir = path.join(targetDir, 'icons');
  mkdirSync(targetIconsDir, { recursive: true });
  for (const icon of iconFiles) {
    cpSync(path.join(ICONS_DIR, icon), path.join(targetIconsDir, icon));
  }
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

function verifyTarget(targetDir, iconFiles) {
  const required = [
    'manifest.json',
    ...SHARED_FILES,
    ...iconFiles.map((icon) => path.join('icons', icon)),
  ];

  for (const rel of required) {
    assertExists(path.join(targetDir, rel));
  }

  const manifestRaw = readFileSync(path.join(targetDir, 'manifest.json'), 'utf8');
  return {
    manifest: JSON.parse(manifestRaw),
    fileCount: required.length,
  };
}

function main() {
  const rootManifestPath = path.join(ROOT_DIR, 'manifest.json');
  assertExists(rootManifestPath);
  assertExists(ICONS_DIR);

  const iconFiles = readdirSync(ICONS_DIR)
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .sort();

  if (iconFiles.length === 0) {
    throw new Error('No PNG icons found in icons/');
  }

  const rootManifestRaw = readFileSync(rootManifestPath, 'utf8');
  const rootManifest = JSON.parse(rootManifestRaw);

  rmSync(DIST_DIR, { recursive: true, force: true });
  mkdirSync(CHROME_DIR, { recursive: true });
  mkdirSync(FIREFOX_DIR, { recursive: true });

  // Chrome build: root files and manifest verbatim
  copySharedAssets(CHROME_DIR, iconFiles);
  writeFileSync(path.join(CHROME_DIR, 'manifest.json'), rootManifestRaw, 'utf8');

  // Firefox build: shared files + derived MV3 manifest
  copySharedAssets(FIREFOX_DIR, iconFiles);
  const firefoxManifest = buildFirefoxManifest(rootManifest);
  writeFileSync(
    path.join(FIREFOX_DIR, 'manifest.json'),
    `${JSON.stringify(firefoxManifest, null, 2)}\n`,
    'utf8'
  );

  const chromeResult = verifyTarget(CHROME_DIR, iconFiles);
  const firefoxResult = verifyTarget(FIREFOX_DIR, iconFiles);

  console.log(
    `Built v${chromeResult.manifest.version}:`
  );
  console.log(
    `  dist/chrome  -> ${chromeResult.fileCount} files (service_worker, min Chrome ${chromeResult.manifest.minimum_chrome_version})`
  );
  console.log(
    `  dist/firefox -> ${firefoxResult.fileCount} files (scripts, gecko ${firefoxResult.manifest.browser_specific_settings.gecko.id}, min ${firefoxResult.manifest.browser_specific_settings.gecko.strict_min_version})`
  );
}

main();
