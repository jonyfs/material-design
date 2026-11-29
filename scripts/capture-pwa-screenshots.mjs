#!/usr/bin/env node
// Captures the manifest screenshots from a running production build with headless Chrome over CDP
// (no npm dependency; uses Node's built-in WebSocket).
//   pnpm build-storybook   (with the STORYBOOK_BASE you want)
//   node scripts/capture-pwa-screenshots.mjs http://127.0.0.1:7907/material-design/
// Writes .storybook/public/screenshots/narrow.png (540x960) and wide.png (1280x720). Set CHROME_BIN if needed.
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, '.storybook/public/screenshots');
const site = (process.argv[2] ?? 'http://127.0.0.1:7907/material-design/').replace(/\/?$/, '/');
const chromeBin = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'google-chrome', 'chromium'].filter(Boolean).find((c) => !c.includes('/') || existsSync(c));
const port = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'pwa-shot-'));
mkdirSync(outDir, {recursive: true});

const shots = [
  {file: 'narrow.png', w: 540, h: 960, mobile: true, url: `${site}iframe.html?id=screens-gallery--default&viewMode=story`},
  {file: 'wide.png', w: 1280, h: 720, mobile: false, url: `${site}?path=/docs/buttons-button--docs&nosw=1`},
];

const chrome = spawn(chromeBin, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], {stdio: 'ignore'});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  let targets;
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); }
  }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) pending.get(m.id)(m); });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const n = ++id;
    pending.set(n, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
    ws.send(JSON.stringify({id: n, method, params}));
  });
  for (const s of shots) {
    await send('Emulation.setDeviceMetricsOverride', {width: s.w, height: s.h, deviceScaleFactor: 1, mobile: s.mobile});
    await send('Page.navigate', {url: s.url});
    await sleep(12000); // stories render client side
    await send('Runtime.evaluate', {expression: "document.querySelectorAll('.pwa-ui').forEach((e) => e.remove())"}); // keep the install card out of the shot
    const {data} = await send('Page.captureScreenshot', {format: 'png'});
    writeFileSync(join(outDir, s.file), Buffer.from(data, 'base64'));
    console.log('wrote', s.file, `${s.w}x${s.h}`);
  }
  ws.close();
} finally {
  chrome.kill('SIGKILL');
  await sleep(500);
  rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 300});
}
