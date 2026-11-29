/**
 * Runtime dynamic colour — a full M3 scheme from an image, at run time.
 *
 * The 101 palette schemes in this system are the STATIC form of dynamic colour: a seed picked by hand,
 * a scheme generated once, values shipped as CSS. This file is the live form, and it is the last of
 * the pipeline the readme used to describe as "documented as a pattern but not implemented":
 *
 *     pixels → quantize → score → seed → buildScheme → apply role variables
 *
 * The last two steps were already here (`_hct.js` generates every scheme in this project). What was
 * missing is the front half: getting from an image to a seed. That is what `quantize` and `score` do.
 *
 *   import {themeFromImage, applyScheme} from './tokens/dynamic-color.js';
 *   const {seed, scheme} = await themeFromImage(imgEl);
 *   applyScheme(document.documentElement, scheme.light);
 *
 * Both halves are portable: `quantize`/`score` take pixels and return hexes, so anything that can
 * produce an RGBA array — canvas on the web, `react-native-image-colors` or an `expo-gl` readback on
 * device — feeds the same code. Only `seedFromImage` is browser-only, because only it touches canvas.
 *
 * Requires `_hct.js`, either as a module (`require`) or already loaded (`globalThis.MDHct`).
 */

/* Resolved at CALL time, not at module-evaluation time — and that distinction is the whole reason this
   is a function. The compiler bundles every project `.js` into `_ds_bundle.js`, and every card and
   template loads that bundle, so a top-level `throw` here fires on pages that never touch dynamic
   colour: one bad module report on all four templates from a file none of them call. `contrast-levels.js`
   had the identical defect for the identical reason, and fixing it there and not here is how the same
   mistake got shipped twice. A helper that is not used must be inert. */
const MD_HCT_CACHE = {v: null};
const MD_HCT_GET = () => {
  if (MD_HCT_CACHE.v) return MD_HCT_CACHE.v;
  if (typeof globalThis !== 'undefined' && globalThis.MDHct) return (MD_HCT_CACHE.v = globalThis.MDHct);
  if (typeof require !== 'undefined') return (MD_HCT_CACHE.v = require('./_hct.js'));
  throw new Error('dynamic-color.js needs tokens/_hct.js loaded first (script tag, or require).');
};

const clamp255 = v => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
const toHex = (r, g, b) => '#' + [r, g, b].map(c => clamp255(c).toString(16).padStart(2, '0')).join('');

/* ── Quantize ───────────────────────────────────────────────────────────────
   Weighted k-means in Lab, over a 5-bit-per-channel histogram. This is MCU's Wsmeans with one
   deliberate difference: MCU seeds its centroids randomly, so the same image can yield two different
   palettes on two runs. A design system that ships generated values cannot have that — the same
   artwork has to give the same scheme every time — so seeding here is deterministic: the most
   populous bucket first, then the most populous bucket at least `spread` away in Lab from every
   centroid already chosen, with `spread` relaxing until k are found. Populous-and-spread also beats
   plain populous, which would return five near-identical greys from a photo. */
function quantize(rgba, maxColors = 16) {
  const counts = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 250) continue;                                  // skip transparency, not a colour
    const key = ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const points = [];
  for (const [key, population] of counts) {
    const r = (((key >> 10) & 31) << 3) | 4, g = (((key >> 5) & 31) << 3) | 4, b = ((key & 31) << 3) | 4;
    const hex = toHex(r, g, b);
    points.push({hex, lab: MD_HCT_GET().rgb2lab(hex), population});
  }
  if (!points.length) return [];
  points.sort((a, b) => b.population - a.population);
  const k = Math.min(maxColors, points.length);
  if (points.length <= k) return points.map(p => ({hex: p.hex, population: p.population}));

  const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  let centroids = [points[0].lab.slice()];
  for (let spread = 40; centroids.length < k && spread >= 0; spread -= 8) {
    for (const p of points) {
      if (centroids.length >= k) break;
      if (centroids.every(c => dist2(c, p.lab) >= spread * spread)) centroids.push(p.lab.slice());
    }
  }
  while (centroids.length < k) centroids.push(points[centroids.length].lab.slice());

  let members = new Array(points.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    let moved = 0;
    for (let i = 0; i < points.length; i++) {
      let best = 0, bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const d = dist2(points[i].lab, centroids[c]);
        if (d < bestD) { bestD = d; best = c; }
      }
      if (members[i] !== best) { members[i] = best; moved++; }
    }
    const sums = centroids.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < points.length; i++) {
      const s = sums[members[i]], w = points[i].population, l = points[i].lab;
      s[0] += l[0] * w; s[1] += l[1] * w; s[2] += l[2] * w; s[3] += w;
    }
    centroids = centroids.map((c, i) => (sums[i][3] ? [sums[i][0] / sums[i][3], sums[i][1] / sums[i][3], sums[i][2] / sums[i][3]] : c));
    if (!moved) break;
  }

  const out = centroids.map((lab, i) => ({
    hex: MD_HCT_GET().rgb2hex(MD_HCT_GET().lab2rgb(lab[0], lab[1], lab[2])),
    population: points.reduce((n, p, j) => (members[j] === i ? n + p.population : n), 0),
  }));
  return out.filter(c => c.population > 0).sort((a, b) => b.population - a.population);
}

/* ── Score ──────────────────────────────────────────────────────────────────
   MCU's `Score.score`, ported: rank by how much of the image a colour occupies AND how chromatic it
   is, because the most common colour in a photograph is nearly always a desaturated background that
   makes a dead scheme. Weights and cutoffs are MCU's own — proportion 0.7, chroma 0.3 above the
   target and 0.1 below it, target chroma 48, hard cutoffs at chroma 5 and 1% of the image. Hues
   within 15° of an already-accepted colour are dropped, so a palette is not five blues.
   The fallback when nothing qualifies is MCU's too: Google Blue. */
const SCORE = {targetChroma: 48, weightProportion: 0.7, weightChromaAbove: 0.3, weightChromaBelow: 0.1, cutoffChroma: 5, cutoffProportion: 0.01, minHueGap: 15};

function score(clusters, {desired = 4, fallback = '#4285f4'} = {}) {
  const total = clusters.reduce((n, c) => n + c.population, 0);
  if (!total) return [fallback];
  const scored = clusters.map(c => {
    const {hue, chroma} = MD_HCT_GET().cam16(c.hex);
    const proportion = c.population / total;
    if (chroma < SCORE.cutoffChroma || proportion < SCORE.cutoffProportion) return null;
    const chromaWeight = chroma < SCORE.targetChroma ? SCORE.weightChromaBelow : SCORE.weightChromaAbove;
    return {hex: c.hex, hue, score: proportion * 100 * SCORE.weightProportion + (chroma - SCORE.targetChroma) * chromaWeight};
  }).filter(Boolean).sort((a, b) => b.score - a.score);

  const chosen = [];
  for (const c of scored) {
    if (chosen.length >= desired) break;
    const gap = h => { const d = Math.abs(h - c.hue) % 360; return d > 180 ? 360 - d : d; };
    if (chosen.every(k => gap(k.hue) >= SCORE.minHueGap)) chosen.push(c);
  }
  return chosen.length ? chosen.map(c => c.hex) : [fallback];
}

/** Pixels → ranked seed candidates. The first is the one to theme with. */
function seedsFromPixels(rgba, {maxColors = 16, desired = 4, fallback} = {}) {
  return score(quantize(rgba, maxColors), {desired, fallback});
}

/* ── Image → seed (browser) ─────────────────────────────────────────────────
   Downsampled to 128px on the long edge before reading pixels. Not an optimisation: a full-resolution
   read is 8 MP of work for a result that does not change, and `getImageData` on a large canvas is
   where this becomes visibly slow. A cross-origin image without CORS throws on read — caught and
   reported, because the alternative is a blank scheme with no explanation. */
async function seedFromImage(source, opts = {}) {
  return (await seedsFromImage(source, opts))[0];
}

async function seedsFromImage(source, {size = 128, ...opts} = {}) {
  if (typeof document === 'undefined') throw new Error('seedFromImage needs a DOM. Off the web, feed seedsFromPixels an RGBA array.');
  const img = typeof source === 'string' ? await loadImage(source) : source;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (!w || !h) throw new Error('seedFromImage: image has no dimensions yet — await its load first.');
  const s = Math.min(1, size / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
  const canvas = document.createElement('canvas');
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(img, 0, 0, cw, ch);
  let data;
  try { data = ctx.getImageData(0, 0, cw, ch).data; }
  catch (e) { throw new Error('seedFromImage: canvas is tainted — the image needs CORS (crossOrigin="anonymous" plus an Access-Control-Allow-Origin header).'); }
  return seedsFromPixels(data, opts);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('seedFromImage: could not load ' + src));
    img.src = src;
  });
}

/* ── Seed → scheme ──────────────────────────────────────────────────────────
   `buildScheme` emits the tonal roles. The four fixed roles and the three aliases below are
   mechanical completions of it, added here rather than there so the generator that produced the 100
   shipped schemes keeps emitting exactly what it emitted: `background`/`onBackground` are M3's
   deprecated aliases of surface (still read by older components), `surfaceTint` is primary by
   definition, and the fixed roles are the primary palette at tones 90/80/10/30, identical in both
   modes — that is what "fixed" means. */
function schemeFromSeed(seed) {
  const built = MD_HCT_GET().buildScheme(seed);
  const p = MD_HCT_GET().corePalette(seed);
  const tone = t => MD_HCT_GET().hct(p.primary[0], p.primary[1], t);
  const fixed = {primaryFixed: tone(90), primaryFixedDim: tone(80), onPrimaryFixed: tone(10), onPrimaryFixedVariant: tone(30)};
  const complete = m => ({...m, ...fixed, background: m.surface, onBackground: m.onSurface, surfaceTint: m.primary});
  return {light: complete(built.light), dark: complete(built.dark)};
}

/** Image → `{seed, candidates, scheme}`. `scheme` is drop-in for `<ThemeProvider scheme={…}>`. */
async function themeFromImage(source, opts = {}) {
  const candidates = await seedsFromImage(source, opts);
  return {seed: candidates[0], candidates, scheme: schemeFromSeed(candidates[0])};
}

/* ── Apply ──────────────────────────────────────────────────────────────────
   Role names are camelCase in JS and kebab-case in CSS, and the mapping is not a plain lowercase:
   `onPrimaryContainer` is `--md-sys-color-on-primary-container`. Writing them onto an element rather
   than into a stylesheet is deliberate — it means a dynamic scheme can theme one hero card while the
   rest of the page keeps the app's brand, which is the actual Expressive use case. Pass
   `document.documentElement` for the whole page. */
const cssVar = role => '--md-sys-color-' + role.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

function cssVarsFor(roles) {
  const out = {};
  for (const [role, value] of Object.entries(roles)) out[cssVar(role)] = value;
  return out;
}

function cssTextFor(roles, selector = ':root') {
  return selector + '{' + Object.entries(cssVarsFor(roles)).map(([k, v]) => k + ':' + v).join(';') + '}';
}

function applyScheme(el, roles) {
  for (const [k, v] of Object.entries(cssVarsFor(roles))) el.style.setProperty(k, v);
  return el;
}

function clearScheme(el, roles) {
  for (const k of Object.keys(cssVarsFor(roles))) el.style.removeProperty(k);
  return el;
}

/* Named `DYNAMIC_API`, not `API`: `_hct.js` already declares a top-level `const API`, and two classic
   scripts share one global scope — the second declaration throws "Identifier 'API' has already been
   declared" and takes the whole card down. */
const DYNAMIC_API = {quantize, score, seedsFromPixels, seedFromImage, seedsFromImage, schemeFromSeed, themeFromImage, applyScheme, clearScheme, cssVarsFor, cssTextFor, cssVar, SCORE};
if (typeof module !== 'undefined') module.exports = DYNAMIC_API;
if (typeof globalThis !== 'undefined') globalThis.MDDynamicColor = DYNAMIC_API;
