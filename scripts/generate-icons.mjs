#!/usr/bin/env node
// Renders the PWA icon set from the committed SVG sources with headless Chrome (no npm dependency).
//   node scripts/generate-icons.mjs
// Renderer: headless Chrome (set CHROME_BIN if it is not found), with the macOS built-in `sips` as a
// fallback when Chrome is missing or hangs (headless Chrome can stall on a locked display). Force one
// with ICON_RENDERER=chrome|sips. Pixel output can differ slightly between renderers.
// Output (all committed): .storybook/public/icons/icon-<size>.png, icon-maskable-512.png,
// apple-touch-icon.png, and .storybook/public/favicon.ico (PNG-compressed ICO with 16, 32, 48).
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, '.storybook/public');
const icons = join(pub, 'icons');

const candidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'google-chrome',
  'google-chrome-stable',
  'chromium',
  'chromium-browser',
].filter(Boolean);

function findChrome() {
  for (const c of candidates) {
    if (c.includes('/') ? existsSync(c) : spawnSync(c, ['--version'], {stdio: 'ignore'}).status === 0) return c;
  }
  return null;
}

let renderer = process.env.ICON_RENDERER || (findChrome() ? 'chrome' : 'sips');
const work = mkdtempSync(join(tmpdir(), 'pwa-icons-'));

function renderChrome(svgFile, size, outFile) {
  const html = join(work, `r-${size}.html`);
  const svgUrl = pathToFileURL(svgFile).href;
  writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent"><img src="${svgUrl}" width="${size}" height="${size}" style="display:block"></body></html>`);
  spawnSync(findChrome(), [
    '--headless=new', `--user-data-dir=${join(work, 'profile')}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars',
    '--default-background-color=00000000', `--window-size=${size},${size}`, `--screenshot=${outFile}`, pathToFileURL(html).href,
  ], {encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL'});
  return existsSync(outFile);
}

function renderSips(svgFile, size, outFile) {
  // sips rasterises SVG at 512 px, then resamples; the sources are 512 px so this only ever shrinks.
  const res = spawnSync('sips', ['-s', 'format', 'png', svgFile, '--out', outFile], {encoding: 'utf8'});
  if (res.status !== 0 || !existsSync(outFile)) return false;
  if (size !== 512) spawnSync('sips', ['-z', String(size), String(size), outFile], {encoding: 'utf8'});
  return true;
}

function render(svgFile, size, outFile) {
  if (renderer === 'chrome') {
    if (renderChrome(svgFile, size, outFile)) return;
    console.warn('headless Chrome produced no output; falling back to sips');
    renderer = 'sips';
  }
  if (!renderSips(svgFile, size, outFile)) throw new Error(`could not render ${svgFile} at ${size}px (no working renderer)`);
}

function ico(pngs) {
  // ICONDIR + one ICONDIRENTRY per image + the PNG payloads (PNG-in-ICO is supported everywhere that matters).
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map(({size, data}) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([head, ...entries, ...pngs.map((p) => p.data)]);
}

try {
  mkdirSync(icons, {recursive: true});
  const any = join(icons, 'icon.svg');
  const maskable = join(icons, 'icon-maskable.svg');
  for (const s of [48, 72, 96, 128, 144, 192, 256, 384, 512]) render(any, s, join(icons, `icon-${s}.png`));
  render(maskable, 512, join(icons, 'icon-maskable-512.png'));
  render(maskable, 180, join(icons, 'apple-touch-icon.png')); // iOS applies its own corner mask: full bleed, opaque
  const small = [16, 32, 48].map((size) => {
    const f = join(work, `fav-${size}.png`);
    render(any, size, f);
    return {size, data: readFileSync(f)};
  });
  writeFileSync(join(pub, 'favicon.ico'), ico(small));
  writeFileSync(join(pub, 'favicon.svg'), readFileSync(any));
  console.log('icons written to', icons);
} finally {
  rmSync(work, {recursive: true, force: true});
}
