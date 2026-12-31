/**
 * The platform-free part of `StateLayer`, kept apart so it runs under `node --test` (StateLayer.jsx
 * imports react-native). The M3 focus layer is a keyboard cue, so it follows `:focus-visible`:
 * react-native-web reports `focused` for mouse focus too, and a clicked control must not keep a
 * 0.10 layer after release.
 */

/**
 * Which opacity the layer draws. Off the web there is no hover, and no input modality to track: a touch does not focus a
 * View, so focus there comes from a keyboard or D-pad.
 */
export function stateLayerOpacity(state, {pressed, hovered, focused}, {isWeb, keyboard} = {}) {
  if (pressed) return state.pressed;
  if (focused && (!isWeb || keyboard)) return state.focus;
  if (isWeb && hovered) return state.hover;
  return 0;
}

/** The keyboard focus ring (M3: 3dp, secondary) follows the same rule as the focus layer, and gives way to the press. */
export function showsFocusRing({focused, pressed}, {isWeb, keyboard} = {}) {
  return Boolean(focused && (!isWeb || keyboard) && !pressed);
}

/**
 * The colour of the ring on device, where the fill under it cannot be measured. The layer's colour is the content colour
 * of the host, which M3 pairs with the host's fill; `secondary` on a `primary` fill is about 1:1.
 */
export function nativeRingColor(color, secondary) {
  return color && color !== 'transparent' ? color : secondary;
}

/** `#rrggbb`, `#rgb` or `rgb()/rgba()` to [r, g, b, a]. */
export function parseColor(c) {
  if (Array.isArray(c)) return c.length === 3 ? [...c, 1] : c;
  if (c[0] === '#') {
    const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1, 9);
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

const RING_ROLES = ['secondary', 'onSurface', 'inverseOnSurface', 'surface', 'inverseSurface', 'primary'];
const worstContrast = (color, backdrops) => Math.min(...backdrops.map((b) => contrastRatio(color, b)));

/**
 * The colour of the keyboard focus ring where it crosses several backdrops: M3's `secondary` where it reaches 3:1 (WCAG 1.4.11)
 * on all of them, else the first theme role that does, else `null`. `colors` is the theme's role map.
 */
export function pickRingColorAcross(backdrops, colors) {
  return RING_ROLES.map((k) => colors[k]).find((c) => c && worstContrast(c, backdrops) >= 3) ?? null;
}

/** The same for one backdrop, but never `null`: when no role reaches 3:1 the best of them. */
export function pickRingColor(backdrop, colors) {
  const ok = pickRingColorAcross([backdrop], colors);
  if (ok) return ok;
  return RING_ROLES.map((k) => colors[k]).filter(Boolean).reduce((best, c) => (contrastRatio(c, backdrop) > contrastRatio(best, backdrop) ? c : best));
}

/** Is a point inside a box with the given corner radii (top left, top right, bottom right, bottom left)? A `null` box is the page canvas. */
function boxHolds({box, radii}, x, y) {
  if (!box) return true;
  if (x < box.left || x > box.right || y < box.top || y > box.bottom) return false;
  const most = Math.min(box.right - box.left, box.bottom - box.top) / 2;
  const [tl, tr, br, bl] = radii.map((r) => Math.min(r, most));
  const cut = (r, cx, cy, sx, sy) => (x - cx) * sx > 0 && (y - cy) * sy > 0 && (x - cx) ** 2 + (y - cy) ** 2 > r ** 2;
  return !(cut(tl, box.left + tl, box.top + tl, -1, -1) || cut(tr, box.right - tr, box.top + tr, 1, -1)
    || cut(br, box.right - br, box.bottom - br, 1, 1) || cut(bl, box.left + bl, box.bottom - bl, -1, 1));
}

/** The middle of each side and of each corner arc of a rounded box grown by `by`. */
function edgePoints({box, radii}, by) {
  const l = box.left - by;
  const t = box.top - by;
  const r = box.right + by;
  const b = box.bottom + by;
  const most = Math.min(r - l, b - t) / 2;
  /* From the corner of a square to the middle of its arc, on each axis. */
  const [tl, tr, br, bl] = radii.map((v) => Math.min(Math.max(0, v + by), most) * (1 - Math.SQRT1_2));
  return [
    [(l + r) / 2, t], [(l + r) / 2, b], [l, (t + b) / 2], [r, (t + b) / 2],
    [l + tl, t + tl], [r - tr, t + tr], [r - br, b - br], [l + bl, b - bl],
  ];
}

/* Just outside the ring's outer edge, and in the 2dp gap inside its 3dp stroke: what the ring is read against. */
const RING_SAMPLES = [1.5, -4];

/**
 * What an outward ring is read against: the distinct colours behind the points around it, each with whether it is `known` (no image
 * or gradient under that point). `ring` is the ring's outer box with its corner radii. `layers` are the host's ancestors, innermost
 * first, as `{box, radii, color, image}`; a `null` box is the page canvas. An ancestor counts only at the points it really covers: the
 * ring may leave it (a 48dp button in a 48dp bar), and then the ring is read against whatever lies further out. Only ancestors are
 * seen: a surface under the ring that is not one of them (a sibling, a scrim) is not.
 */
export function ringBackdrops(ring, layers) {
  const seen = new Map();
  for (const [x, y] of RING_SAMPLES.flatMap((by) => edgePoints(ring, by))) {
    const chain = [];
    let known = true;
    for (const layer of layers) {
      if (!boxHolds(layer, x, y)) continue;
      chain.push(layer.color);
      /* A background-image above the first opaque colour is a surface this cannot sample. */
      if (layer.image) known = false;
      if (parseColor(layer.color)[3] === 1) break;
    }
    const color = chain.reduceRight((under, c) => compositeOver(c, under), [255, 255, 255, 1]);
    seen.set(`${color} ${known}`, {color, known});
  }
  return [...seen.values()];
}

const LOGICAL = ['borderTopStartRadius', 'borderTopEndRadius', 'borderBottomStartRadius', 'borderBottomEndRadius'];
const PHYSICAL = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'];

/**
 * The corner styles of the layer and the ring. `corners` is the host's own style (or part of it): any corner radius in it wins over
 * `radius`, as it does on the host. `grow` maps each radius (the ring sits outside the host, so its corners are larger).
 * With uneven corners all four are written out, in the same logical or physical keys the caller used: a `borderRadius` next to them
 * is expanded by react-native-web, and an update of it alone (an animated radius) would then paint over the caller's corners.
 */
export function cornerStyle(radius, corners, grow = (v) => v) {
  const base = corners?.borderRadius ?? radius;
  const given = (keys) => keys.some((k) => corners?.[k] != null);
  const families = [PHYSICAL, LOGICAL].filter(given);
  if (!families.length) return {borderRadius: grow(base)};
  const out = {};
  families.forEach((keys, i) => {
    /* Both families at once: the first writes all four corners, the second only its own. */
    for (const k of keys) if (i === 0 || corners[k] != null) out[k] = grow(corners[k] ?? base);
  });
  return out;
}

/**
 * Does the ring's outer box survive a clipping ancestor? `clip` is the ancestor's PADDING box (overflow clips there, inside
 * its border), `radius` its corner radius: one number, or four in CSS order (top left, top right, bottom right, bottom left). The
 * padding box is rounded like the border box, so a corner of the ring that lies outside its arc is cut. Boxes are {left, top, right, bottom}. Touching an edge is not cut.
 */
export function ringFitsInClip(ring, clip, radius) {
  const e = 0.5;
  if (ring.left < clip.left - e || ring.top < clip.top - e || ring.right > clip.right + e || ring.bottom > clip.bottom + e) return false;
  const [tl, tr, br, bl] = Array.isArray(radius) ? radius : [radius, radius, radius, radius];
  /* [arc radius, ring corner x, y, arc centre x, y, direction toward the clip corner on each axis] */
  const corners = [
    [tl, ring.left, ring.top, clip.left + tl, clip.top + tl, -1, -1],
    [tr, ring.right, ring.top, clip.right - tr, clip.top + tr, 1, -1],
    [br, ring.right, ring.bottom, clip.right - br, clip.bottom - br, 1, 1],
    [bl, ring.left, ring.bottom, clip.left + bl, clip.bottom - bl, -1, 1],
  ];
  return corners.every(([r, x, y, cx, cy, sx, sy]) => !(r > 0) || (x - cx) * sx <= 0 || (y - cy) * sy <= 0 || (x - cx) ** 2 + (y - cy) ** 2 <= (r + e) ** 2);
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
 * The four computed corner radii of a box in px, in the order given, or `null` when that is not honest: `parseFloat('50%')` reads a
 * percentage as pixels and takes the first value of an elliptical `10px 200px`. Only plain px values are trusted; anything else is
 * risky and the caller demotes the ring to inset.
 */
export function clipRadii(values) {
  const out = [];
  for (const v of values) {
    const s = (v ?? '').trim();
    const m = /^(\d+(?:\.\d+)?)px$/.exec(s || '0px');
    if (!m) return null;
    out.push(parseFloat(m[1]));
  }
  return out;
}

/** A mask (it hides paint without overflow) or the legacy `clip` (only applies to an absolutely positioned box) cuts the ring somewhere this cannot measure. `cs` is a computed style. */
export function clipsByMaskOrRect(cs) {
  const mask = cs.maskImage || cs.webkitMaskImage;
  if (mask && mask !== 'none') return true;
  const border = [cs.maskBorderSource, cs.webkitMaskBoxImageSource];
  if (border.some((source) => source && source !== 'none')) return true;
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
