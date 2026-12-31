import test from 'node:test';
import assert from 'node:assert/strict';
import {stateLayerOpacity, showsFocusRing, createModality, ringFitsInClip, isTranslationOnly, clipRadii, clipsByMaskOrRect, parseColor, cornerStyle, ringBackdrops, pickRingColorAcross, nativeRingColor} from './stateLayer-core.js';

test('clipRadii: the px radius of each corner, or null when a corner is a percentage or elliptical (not safe to reduce to one number)', () => {
  assert.deepEqual(clipRadii(['0px', '0px', '0px', '0px']), [0, 0, 0, 0]);
  assert.deepEqual(clipRadii(['4px', '24px', '0px', '8.5px']), [4, 24, 0, 8.5]);
  assert.deepEqual(clipRadii(['', undefined, '0px', '0px']), [0, 0, 0, 0], 'missing values read as no radius');
  assert.equal(clipRadii(['50%', '50%', '50%', '50%']), null, 'a percentage is not pixels');
  assert.equal(clipRadii(['10px 200px', '10px 200px', '10px 200px', '10px 200px']), null, 'elliptical: two values');
  assert.equal(clipRadii(['10px', '10px', '10px', '5%']), null, 'one risky corner is enough');
  assert.equal(clipRadii(['calc(10px + 5%)', '0px', '0px', '0px']), null);
});

test('clipsByMaskOrRect: a mask image or a legacy clip on an absolutely positioned box is a clip the ring cannot rely on', () => {
  assert.equal(clipsByMaskOrRect({maskImage: 'none', clip: 'auto', position: 'static'}), false);
  assert.equal(clipsByMaskOrRect({maskImage: 'linear-gradient(black, transparent)', clip: 'auto', position: 'static'}), true);
  assert.equal(clipsByMaskOrRect({webkitMaskImage: 'url(a.png)', position: 'static'}), true);
  assert.equal(clipsByMaskOrRect({maskImage: 'none', clip: 'rect(0px, 9px, 9px, 0px)', position: 'absolute'}), true);
  assert.equal(clipsByMaskOrRect({maskImage: 'none', clip: 'rect(0px, 9px, 9px, 0px)', position: 'fixed'}), true);
  assert.equal(clipsByMaskOrRect({maskImage: 'none', clip: 'rect(0px, 9px, 9px, 0px)', position: 'relative'}), false, 'clip only applies to absolute and fixed');
  assert.equal(clipsByMaskOrRect({maskImage: '', clip: '', position: ''}), false);
});

test('isTranslationOnly: none and pure translations pass, anything that scales, rotates or skews does not', () => {
  assert.equal(isTranslationOnly('none'), true);
  assert.equal(isTranslationOnly('matrix(1, 0, 0, 1, 0, 0)'), true);
  assert.equal(isTranslationOnly('matrix(1, 0, 0, 1, 12.5, -4)'), true);
  assert.equal(isTranslationOnly('matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 4, 0, 1)'), true);
  assert.equal(isTranslationOnly('matrix(2, 0, 0, 2, 0, 0)'), false);
  assert.equal(isTranslationOnly('matrix(0.7071, 0.7071, -0.7071, 0.7071, 0, 0)'), false);
  assert.equal(isTranslationOnly('matrix(1, 0, 0.5, 1, 0, 0)'), false);
  assert.equal(isTranslationOnly('matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0.001, 0, 0, 0, 1)'), false, 'perspective');
  assert.equal(isTranslationOnly('garbage'), false);
});

const clip = {left: 0, top: 0, right: 200, bottom: 100};
const box = (l, t, r, b) => ({left: l, top: t, right: r, bottom: b});

test('ringFitsInClip: a ring inside a padding box fits, one crossing an edge does not', () => {
  assert.equal(ringFitsInClip(box(50, 20, 120, 60), clip, 0), true);
  assert.equal(ringFitsInClip(box(0, 20, 120, 60), clip, 0), true, 'touching the edge is not cut');
  assert.equal(ringFitsInClip(box(-1, 20, 120, 60), clip, 0), false);
  assert.equal(ringFitsInClip(box(50, 20, 201, 60), clip, 0), false);
  assert.equal(ringFitsInClip(box(50, -0.6, 120, 60), clip, 0), false);
  assert.equal(ringFitsInClip(box(50, 20, 120, 100.6), clip, 0), false);
});

test('ringFitsInClip: a rounded clip cuts a ring whose corner lies outside the arc, not one along the straight edge', () => {
  assert.equal(ringFitsInClip(box(0, 0, 40, 30), clip, 24), false);
  assert.equal(ringFitsInClip(box(5, 5, 40, 30), clip, 24), false, 'corner point (5,5) is outside a 24px arc');
  assert.equal(ringFitsInClip(box(10, 10, 40, 30), clip, 24), true, 'corner point (10,10) is inside it');
  assert.equal(ringFitsInClip(box(60, 0, 120, 30), clip, 24), true, 'along the top edge, past the arc');
  assert.equal(ringFitsInClip(box(176, 76, 195, 95), clip, 24), false, 'bottom-right arc');
});

test('ringFitsInClip: each corner is judged by its own radius (a side sheet rounds only the two corners off the window edge)', () => {
  /* top left, top right, bottom right, bottom left */
  const sheet = [28, 0, 0, 28];
  assert.equal(ringFitsInClip(box(160, 3, 197, 40), clip, sheet), true, 'next to the square top-right corner');
  assert.equal(ringFitsInClip(box(3, 3, 40, 40), clip, sheet), false, 'inside the rounded top-left arc');
  assert.equal(ringFitsInClip(box(160, 60, 197, 97), clip, sheet), true, 'square bottom right');
  assert.equal(ringFitsInClip(box(3, 60, 40, 97), clip, sheet), false, 'rounded bottom left');
});

test('cornerStyle: one radius stays one borderRadius', () => {
  assert.deepEqual(cornerStyle(16), {borderRadius: 16});
  assert.deepEqual(cornerStyle(16, undefined, (v) => v + 5), {borderRadius: 21});
  assert.deepEqual(cornerStyle(16, {backgroundColor: 'red', width: 4}), {borderRadius: 16}, 'other style keys are ignored');
  assert.deepEqual(cornerStyle(16, {borderRadius: 4}), {borderRadius: 4});
});

test('cornerStyle: uneven corners fall back to the base radius, in the caller\'s own logical or physical keys, and grow one by one', () => {
  assert.deepEqual(cornerStyle(28, {borderTopEndRadius: 8, borderBottomEndRadius: 8}),
    {borderTopStartRadius: 28, borderTopEndRadius: 8, borderBottomStartRadius: 28, borderBottomEndRadius: 8});
  assert.deepEqual(cornerStyle(0, {borderTopLeftRadius: 28, borderTopRightRadius: 28}, (v) => v + 5),
    {borderTopLeftRadius: 33, borderTopRightRadius: 33, borderBottomLeftRadius: 5, borderBottomRightRadius: 5});
  assert.deepEqual(cornerStyle(28, {borderTopEndRadius: undefined}), {borderRadius: 28}, 'an undefined corner is no corner');
  assert.equal(cornerStyle(28, {borderTopLeftRadius: 0}).borderTopLeftRadius, 0, 'zero is a radius');
});

/* A 48 tall button (100..180 x 100..148) in a bar that ends with it above and below: the Snackbar's geometry. */
const RING = {box: box(95, 95, 185, 153), radii: [9, 9, 9, 9]};
const DARK = '#322f35';
const PAGE = '#fef7ff';
const page = {box: null, radii: [0, 0, 0, 0], color: PAGE, image: false};
const colorsOf = (list) => list.map((b) => b.color.slice(0, 3).map(Math.round).join()).sort();

test('ringBackdrops: an ancestor counts only where the ring lies over it', () => {
  const bar = {box: box(20, 100, 300, 148), radii: [4, 4, 4, 4], color: DARK, image: false};
  assert.deepEqual(colorsOf(ringBackdrops(RING, [bar, page])), ['254,247,255', '50,47,53'], 'the ring crosses out of the bar');
  const big = {...bar, box: box(20, 20, 300, 248)};
  assert.deepEqual(colorsOf(ringBackdrops(RING, [big, page])), ['50,47,53'], 'the ring stays inside');
  const elsewhere = {...bar, box: box(400, 400, 500, 500)};
  assert.deepEqual(colorsOf(ringBackdrops(RING, [elsewhere, page])), ['254,247,255'], 'an ancestor the host left is not behind the ring');
});

test('ringBackdrops: a rounded ancestor does not back the ring outside its arc', () => {
  const round = {box: box(90, 90, 190, 158), radii: [34, 34, 34, 34], color: DARK, image: false};
  assert.deepEqual(colorsOf(ringBackdrops({...RING, radii: [5, 5, 5, 5]}, [round, page])), ['254,247,255', '50,47,53']);
});

test('ringBackdrops: translucent layers composite, and an image under the ring is unknown unless something opaque covers it', () => {
  const tint = {box: null, radii: [0, 0, 0, 0], color: 'rgba(0, 0, 0, 0.5)', image: false};
  assert.deepEqual(colorsOf(ringBackdrops(RING, [tint, {...page, color: '#ffffff'}])), ['128,128,128']);
  const photo = {...page, color: 'rgba(0, 0, 0, 0)', image: true};
  assert.equal(ringBackdrops(RING, [photo, page]).some((b) => !b.known), true);
  assert.equal(ringBackdrops(RING, [page, photo]).every((b) => b.known), true);
});

const LIGHT = {secondary: '#625b71', onSurface: '#1d1b20', inverseOnSurface: '#f5eff7', surface: '#fef7ff', inverseSurface: '#322f35', primary: '#6750a4'};

test('pickRingColorAcross: one colour at 3:1 on every backdrop, or null when no role manages it', () => {
  assert.equal(pickRingColorAcross([PAGE, '#e6e0e9'], LIGHT), '#625b71');
  assert.equal(pickRingColorAcross([PAGE, DARK], LIGHT), null, 'a light page and an inverse bar together');
  assert.equal(pickRingColorAcross([DARK], LIGHT), '#f5eff7');
});

const state = {hover: 0.08, focus: 0.1, pressed: 0.1, dragged: 0.16};

test('native: pressed beats focus, focus draws the focus layer, hover never does', () => {
  assert.equal(stateLayerOpacity(state, {pressed: true, focused: true}, {isWeb: false}), state.pressed);
  assert.equal(stateLayerOpacity(state, {pressed: false, hovered: true}, {isWeb: false}), 0);
  /* A touch never focuses a View, so there is no input modality to track on a device. */
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true}, {isWeb: false, keyboard: false}), state.focus);
  assert.equal(stateLayerOpacity(state, {pressed: false}, {isWeb: false}), 0);
});

test('web: pressed beats focus beats hover, and focus needs keyboard modality', () => {
  const web = {isWeb: true, keyboard: true};
  assert.equal(stateLayerOpacity(state, {pressed: true, focused: true, hovered: true}, web), state.pressed);
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true, hovered: true}, web), state.focus);
  assert.equal(stateLayerOpacity(state, {pressed: false, hovered: true}, web), state.hover);
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true}, {isWeb: true, keyboard: false}), 0);
  /* mouse focus while the pointer is still over the item falls back to hover */
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true, hovered: true}, {isWeb: true, keyboard: false}), state.hover);
});

test('modality: starts keyboard, a pointer press switches to pointer, a real key switches back', () => {
  const m = createModality();
  assert.equal(m.keyboard, true);
  m.pointerDown();
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'Meta', metaKey: true});
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'c', ctrlKey: true});
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'Tab'});
  assert.equal(m.keyboard, true);
});

test('focus ring: for keyboard focus, never while pressed', () => {
  assert.equal(showsFocusRing({focused: true}, {isWeb: true, keyboard: true}), true);
  assert.equal(showsFocusRing({focused: true}, {isWeb: true, keyboard: false}), false);
  assert.equal(showsFocusRing({focused: true, pressed: true}, {isWeb: true, keyboard: true}), false);
  assert.equal(showsFocusRing({focused: false}, {isWeb: true, keyboard: true}), false);
  assert.equal(showsFocusRing({focused: true}, {isWeb: false, keyboard: false}), true);
  assert.equal(showsFocusRing({focused: true, pressed: true}, {isWeb: false}), false);
  assert.equal(showsFocusRing({focused: false}, {isWeb: false}), false);
});

test('modality: a screen-reader chord (ctrl+alt) is keyboard input, a lone browser shortcut is not', () => {
  const m = createModality();
  m.pointerDown();
  m.keyDown({ctrlKey: true, altKey: true});
  assert.equal(m.keyboard, true);
  m.pointerDown();
  m.keyDown({metaKey: true});
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'Tab'});
  assert.equal(m.keyboard, true);
});

/* The ring colour is chosen from the surface the ring sits on. Worst case over every shipped scheme, both modes,
   against the backdrops a ring can land on (outward: the surrounding surface; inset fallback: the host's own fill). */
import {loadScheme, catalogueSlugs, loadBaseline} from '../theme/catalogue-node.js';
import {platformSchemes, platformSlugs} from '../theme/platform-schemes.js';
import {pickRingColor, contrastRatio} from './stateLayer-core.js';

const BACKDROPS = ['surface', 'surfaceDim', 'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest', 'primaryContainer', 'secondaryContainer', 'tertiaryContainer', 'errorContainer',
  'inverseSurface', 'primary', 'secondary', 'tertiary', 'error'];

test('focus ring colour: at least 3:1 on every backdrop of every shipped scheme, light and dark', async () => {
  const schemes = [await loadBaseline(), ...platformSlugs.map((s) => platformSchemes[s])];
  for (const slug of catalogueSlugs()) schemes.push(await loadScheme(slug));
  let checked = 0;
  for (const scheme of schemes) {
    for (const mode of ['light', 'dark']) {
      const c = scheme[mode] ?? scheme;
      if (!c.surface) continue;
      for (const b of BACKDROPS) {
        const ring = pickRingColor(c[b], c);
        const r = contrastRatio(ring, c[b]);
        assert.ok(r >= 3, `${mode} ${b}: ${ring} is ${r.toFixed(2)}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 1000);
});

test('focus ring colour: the M3 secondary wherever it already reaches 3:1', () => {
  assert.equal(pickRingColor('#fef7ff', {secondary: '#625b71', onSurface: '#1d1b20', inverseOnSurface: '#f5eff7'}), '#625b71');
  assert.notEqual(pickRingColor('#6750a4', {secondary: '#625b71', onSurface: '#1d1b20', inverseOnSurface: '#f5eff7'}), '#625b71');
});

test('parseColor: #rrggbbaa keeps its alpha (it was cut to six digits and read as opaque)', () => {
  assert.deepEqual(parseColor('#00000080'), [0, 0, 0, 128 / 255]);
  assert.deepEqual(parseColor('#ff000000'), [255, 0, 0, 0]);
  assert.deepEqual(parseColor('#336699'), [51, 102, 153, 1]);
  assert.deepEqual(parseColor('#fff'), [255, 255, 255, 1]);
});

test('native ring colour: the content colour of the host, else secondary', () => {
  assert.equal(nativeRingColor('#ffffff', '#625b71'), '#ffffff');
  assert.equal(nativeRingColor(undefined, '#625b71'), '#625b71');
  assert.equal(nativeRingColor('transparent', '#625b71'), '#625b71');
});

test('a mask-border cuts the ring like a mask-image', () => {
  assert.equal(clipsByMaskOrRect({maskBorderSource: 'linear-gradient(black, black)'}), true);
  assert.equal(clipsByMaskOrRect({webkitMaskBoxImageSource: 'linear-gradient(black, black)'}), true);
  assert.equal(clipsByMaskOrRect({maskBorderSource: 'none', webkitMaskBoxImageSource: 'none'}), false);
});
