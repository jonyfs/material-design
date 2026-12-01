/**
 * The platform-free part of `StateLayer`, kept apart so it runs under `node --test` (StateLayer.jsx
 * imports react-native). The M3 focus layer is a keyboard cue, so it follows `:focus-visible`:
 * react-native-web reports `focused` for mouse focus too, and a clicked control must not keep a
 * 0.10 layer after release.
 */

/** Which opacity the layer draws. Off the web only `pressed` exists; hover and focus have no meaning there. */
export function stateLayerOpacity(state, {pressed, hovered, focused}, {isWeb, keyboard} = {}) {
  if (pressed) return state.pressed;
  if (!isWeb) return 0;
  if (focused && keyboard) return state.focus;
  if (hovered) return state.hover;
  return 0;
}

/** The keyboard focus ring (M3: 3dp, secondary) follows the same rule as the focus layer, and gives way to the press. */
export function showsFocusRing({focused, pressed}, {isWeb, keyboard} = {}) {
  return Boolean(isWeb && focused && keyboard && !pressed);
}

/** `#rrggbb`, `#rgb` or `rgb()/rgba()` to [r, g, b, a]. */
export function parseColor(c) {
  if (Array.isArray(c)) return c.length === 3 ? [...c, 1] : c;
  if (c[0] === '#') {
    const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1, 7);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1);
  }
  const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
  return [m[0], m[1], m[2], m[3] ?? 1];
}

/** `top` painted over an opaque `bottom`. */
export function compositeOver(top, bottom) {
  const [t, b] = [parseColor(top), parseColor(bottom)];
  return [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
}

function luminance([r, g, b]) {
  const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio of two colours (alpha ignored: pass opaque colours). */
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(parseColor(a)), luminance(parseColor(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The colour of the keyboard focus ring for a given backdrop: M3's `secondary` where it reaches 3:1 (WCAG 1.4.11),
 * else the first theme role that does, else the best of them. `colors` is the theme's role map.
 */
export function pickRingColor(backdrop, colors) {
  const roles = ['secondary', 'onSurface', 'inverseOnSurface', 'surface', 'inverseSurface', 'primary'].map((k) => colors[k]).filter(Boolean);
  const ok = roles.find((c) => contrastRatio(c, backdrop) >= 3);
  return ok ?? roles.reduce((best, c) => (contrastRatio(c, backdrop) > contrastRatio(best, backdrop) ? c : best));
}

/**
 * Does the ring's outer box survive a clipping ancestor? `clip` is the ancestor's PADDING box (overflow clips there, inside
 * its border), `radius` the largest corner radius of that clip (the padding box is rounded like the border box, so a corner
 * of the ring that lies outside the arc is cut). Boxes are {left, top, right, bottom}. Touching an edge is not cut.
 */
export function ringFitsInClip(ring, clip, radius) {
  const e = 0.5;
  if (ring.left < clip.left - e || ring.top < clip.top - e || ring.right > clip.right + e || ring.bottom > clip.bottom + e) return false;
  if (!(radius > 0)) return true;
  const r = radius;
  /* [ring corner x, y, arc centre x, y, direction toward the clip corner on each axis] */
  const corners = [
    [ring.left, ring.top, clip.left + r, clip.top + r, -1, -1],
    [ring.right, ring.top, clip.right - r, clip.top + r, 1, -1],
    [ring.left, ring.bottom, clip.left + r, clip.bottom - r, -1, 1],
    [ring.right, ring.bottom, clip.right - r, clip.bottom - r, 1, 1],
  ];
  return corners.every(([x, y, cx, cy, sx, sy]) => (x - cx) * sx <= 0 || (y - cy) * sy <= 0 || (x - cx) ** 2 + (y - cy) ** 2 <= (r + e) ** 2);
}

/**
 * Is a computed `transform` harmless to the ring? `none` and pure translations are: every rect the check reads already includes the
 * translation, and nothing scales, rotates, skews or gets perspective. react-native-web's ScrollView ships `translateZ(0)`, which
 * computes to the identity matrix.
 */
export function isTranslationOnly(transform) {
  if (!transform || transform === 'none') return true;
  const m = /^matrix(3d)?\(([^)]*)\)$/.exec(transform.trim());
  if (!m) return false;
  const v = m[2].split(',').map((x) => parseFloat(x));
  if (v.some((x) => !Number.isFinite(x))) return false;
  const want = m[1] ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, null, null, null, 1] : [1, 0, 0, 1, null, null];
  return v.length === want.length && want.every((w, i) => w === null || Math.abs(v[i] - w) < 1e-6);
}

/**
 * One number for the four computed corner radii of a clip, or `null` when that is not honest: `parseFloat('50%')` reads a percentage as
 * pixels and takes the first value of an elliptical `10px 200px`. Only plain px values are trusted (the largest wins); anything else is
 * risky and the caller demotes the ring to inset.
 */
export function clipRadius(values) {
  let max = 0;
  for (const v of values) {
    const s = (v ?? '').trim();
    if (s === '') continue;
    const m = /^(\d+(?:\.\d+)?)px$/.exec(s);
    if (!m) return null;
    max = Math.max(max, parseFloat(m[1]));
  }
  return max;
}

/** A mask (it hides paint without overflow) or the legacy `clip` (only applies to an absolutely positioned box) cuts the ring somewhere this cannot measure. `cs` is a computed style. */
export function clipsByMaskOrRect(cs) {
  const mask = cs.maskImage || cs.webkitMaskImage;
  if (mask && mask !== 'none') return true;
  return Boolean(cs.clip && cs.clip !== 'auto' && (cs.position === 'absolute' || cs.position === 'fixed'));
}

/** Last input modality, the way the focus-visible polyfill tracks it. Starts as keyboard so programmatic focus shows the layer. */
export function createModality() {
  const m = {
    keyboard: true,
    pointerDown() { m.keyboard = false; },
    /* ctrl/alt/meta alone are browser shortcuts (ctrl+click), but ctrl+alt is the VoiceOver chord: keyboard input. */
    keyDown(e) { if (!(e.metaKey || e.altKey || e.ctrlKey) || (e.ctrlKey && e.altKey)) m.keyboard = true; },
  };
  return m;
}
