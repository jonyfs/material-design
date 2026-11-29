#!/usr/bin/env node
// Runs after `storybook build`: stamps .storybook/public/sw.js with the precache list and a build id,
// and checks that every file the manifest points to made it into the output.
//   node scripts/pwa-postbuild.mjs [outDir]      (default: storybook-static)
// STORYBOOK_BASE must match the one used for the build (default "/"). GITHUB_SHA, when set, prefixes the
// build id for traceability; the id always also contains a hash of the precached bytes, so any change in
// the output changes the cache names and old caches are dropped on activate.
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, posix, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] ?? join(root, 'storybook-static'));
const base = process.env.STORYBOOK_BASE ?? '/';
const template = join(root, '.storybook/public/sw.js');

if (!existsSync(join(out, 'index.html'))) throw new Error(`${out} has no index.html: run storybook build first`);

const exists = (p) => existsSync(join(out, p)) && statSync(join(out, p)).isFile();
const isFont = (p) => /\.(woff2?|ttf|otf)$/i.test(p);

function walk(dir) {
  const acc = [];
  for (const name of readdirSync(join(out, dir), {withFileTypes: true})) {
    const rel = posix.join(dir, name.name);
    if (name.isDirectory()) acc.push(...walk(rel));
    else acc.push(rel);
  }
  return acc;
}

const list = new Set(['', 'index.html', 'iframe.html', 'offline.html', 'manifest.webmanifest', 'pwa-register.js', 'pwa-core.js', 'favicon.svg', 'favicon.ico']);
for (const f of walk('icons')) list.add(f);

// Everything index.html and iframe.html load on their own (scripts, stylesheets, modulepreloads),
// minus fonts: the 4 MB Material Symbols font is cached at runtime, with a cap.
const origin = 'http://precache.invalid';
for (const page of ['index.html', 'iframe.html']) {
  const html = readFileSync(join(out, page), 'utf8');
  for (const m of html.matchAll(/\b(?:src|href)="([^"#]+)"/g)) {
    let u;
    try { u = new URL(m[1], origin + base); } catch { continue; }
    if (u.origin !== origin || !u.pathname.startsWith(base)) continue;
    const rel = u.pathname.slice(base.length);
    if (rel && exists(rel) && !isFont(rel) && !rel.endsWith('.map') && rel !== 'sw.js') list.add(rel);
  }
}
// The manager is a set of ES modules that import each other: take the whole manager and addon bundles.
for (const dir of ['sb-manager', 'sb-addons']) {
  for (const f of walk(dir)) if (/\.(js|css)$/.test(f)) list.add(f);
}
for (const f of walk('sb-common-assets')) list.add(f); // small Nunito Sans faces used by the manager

const precache = [...list].sort();
for (const p of precache) if (p && !exists(p)) throw new Error(`precache entry missing from output: ${p}`);

const hash = createHash('sha256');
for (const p of precache) {
  hash.update(p).update('\0');
  if (p) hash.update(readFileSync(join(out, p)));
}
hash.update(readFileSync(template));
hash.update(readFileSync(join(out, 'pwa-core.js')));
const sha = (process.env.GITHUB_SHA ?? '').slice(0, 7);
const buildId = `${sha ? `${sha}-` : ''}${hash.digest('hex').slice(0, 10)}`;

let sw = readFileSync(template, 'utf8');
if (!sw.includes("'__BUILD_ID__'") || !sw.includes('/*__PRECACHE__*/ []')) throw new Error('sw.js template placeholders not found');
sw = sw.replace("'__BUILD_ID__'", JSON.stringify(buildId)).replace('/*__PRECACHE__*/ []', JSON.stringify(precache));
writeFileSync(join(out, 'sw.js'), sw);

// Manifest sanity: every icon, shortcut icon and screenshot must be a real file in the output.
const manifest = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8'));
const refs = [
  ...manifest.icons.map((i) => i.src),
  ...(manifest.screenshots ?? []).map((i) => i.src),
  ...(manifest.shortcuts ?? []).flatMap((s) => (s.icons ?? []).map((i) => i.src)),
];
const missing = refs.filter((r) => !exists(r));
if (missing.length) throw new Error(`manifest references missing files: ${missing.join(', ')}`);

const bytes = precache.reduce((n, p) => n + (p ? statSync(join(out, p)).size : 0), 0);
console.log(`pwa: build id ${buildId}, ${precache.length} precache entries (${(bytes / 1048576).toFixed(1)} MB), ${relative(root, out)}/sw.js written`);
