/**
 * Dynamic colour for the native side — a scheme from a seed, in the shape `ThemeProvider` takes.
 *
 * The web module (`tokens/dynamic-color.js`) runs the whole pipeline because a browser can read an
 * image's pixels. React Native cannot: there is no canvas and no `getImageData` in the base library.
 * So the halves split honestly —
 *
 *   pixels → seed     needs a dependency on device (`react-native-image-colors`, an `expo-gl`
 *                     readback, or `expo-image-manipulator` + a decode). Give this module the pixels
 *                     and it does the rest with no dependency at all.
 *   seed → scheme     pure arithmetic, identical on both runtimes, no dependency ever.
 *
 *     import {schemeFromSeed} from './theme/dynamic-color.js';
 *     const {primary} = await ImageColors.getColors(uri);
 *     <ThemeProvider scheme={schemeFromSeed(primary)}>
 *
 * The generator is the same `_hct.js` that produced the 100 shipped schemes, so a runtime scheme and a
 * catalogue scheme are the same kind of object built the same way — not two colour systems that happen
 * to agree.
 *
 * `_hct.js` and `dynamic-color.js` are CommonJS on purpose: the specimen cards load them as plain
 * `<script>` tags, and a file with an `export` statement is a syntax error in a classic script. They are
 * therefore resolved at CALL time — from the global they publish if already loaded, otherwise through
 * `require`, which Metro provides. A static `import` would look tidier and fails in the browser
 * preview, where an unresolved import is silently `undefined` rather than an error.
 */

const engine = () => {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  if (g.MDDynamicColor && g.MDHct) return {dc: g.MDDynamicColor, hct: g.MDHct};
  if (typeof require === 'function') {
    // eslint-disable-next-line global-require
    return {dc: require('../../tokens/dynamic-color.js'), hct: require('../../tokens/_hct.js')};
  }
  throw new Error('dynamic-color: load tokens/_hct.js and tokens/dynamic-color.js first.');
};

/** Seed hex → `{light, dark}`, every M3 role, ready for `<ThemeProvider scheme={…}>`. */
export function schemeFromSeed(seed) {
  return engine().dc.schemeFromSeed(seed);
}

/** RGBA bytes → `{light, dark}`. Quantize, score, generate — the same code the web path runs. */
export function schemeFromPixels(rgba, opts) {
  const {dc} = engine();
  return dc.schemeFromSeed(dc.seedsFromPixels(rgba, opts)[0]);
}

/** RGBA bytes → ranked seed candidates, most themeable first. */
export function seedsFromPixels(rgba, opts) {
  return engine().dc.seedsFromPixels(rgba, opts);
}

/**
 * The tonal palettes behind a seed, for anyone who needs a tone the roles do not expose.
 * Named `tonalPalette` rather than `palette` because `theme/tokens.js` already exports a `palette` and
 * sibling modules in one namespace cannot both win that name.
 */
export function tonalPalette(seed) {
  const {hct} = engine();
  const p = hct.corePalette(seed);
  return {hue: p.hue, tone: (name, t) => hct.hct(p[name][0], p[name][1], t)};
}

export default {schemeFromSeed, schemeFromPixels, seedsFromPixels, tonalPalette};
