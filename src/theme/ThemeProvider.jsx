import React from 'react';
/* The COLOUR barrel, not themes.js. `themes.js` carries picker metadata — name, hue label, group,
   seed — and no colour roles at all, so resolving `allThemes[theme][mode]` against it yields
   undefined for every slug and every themed page falls through to the baseline palette. The two
   modules were split so a picker could show a hundred labels without pulling a hundred schemes; this
   import has to be the half that actually holds the colours. */
import allThemes from './theme-schemes';
import tokens, {palette} from './tokens';
import {themeMeta} from './themes';
import {overrideShape, overrideTypescale} from './overrides.js';
import {resolveColors, needsEngine, loadVariantEngine, isEngineReady, BASELINE_SEED} from './resolve';
/* The context lives in its own module so components can read the theme without importing this one:
   this module carries the hundred-scheme catalogue and the colour engine, and a static import is
   bundled whichever prop the caller passes. Re-exported below so every existing
   `import {useTheme} from './ThemeProvider'` keeps working. */
import {ThemeContext, useTheme} from './ThemeContext';
import {useReducedMotion} from '../rn';

/* On the web the provider ALSO publishes its resolved roles as `--md-sys-color-*` on a
   `display: contents` wrapper. Context reaches components; it never reached CSS, so the focus ring —
   `var(--md-sys-color-secondary)` — kept the page's light value inside a dark provider and measured
   2.88:1 on the dark surface. Now the cascade and the context agree inside every provider. */
const IS_WEB = typeof document !== 'undefined' && !(typeof navigator !== 'undefined' && navigator.product === 'ReactNative');
const roleVar = (k) => '--md-sys-color-' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/**
 * Theme delivery for React Native.
 *
 * On the web a theme is a CSS scope — `[data-theme="periwinkle"]` — and the cascade resolves every
 * `var()` beneath it. React Native has no cascade and no custom properties, so the same job is done
 * by context: this provider resolves a brand slug plus a mode into one role map and hands it down.
 *
 * That difference has a consequence worth stating, because it changes how you write components: on
 * the web a component can be theme-agnostic and simply reference `var(--md-sys-color-primary)`. In
 * RN it cannot. Every component that uses colour must call `useTheme()` and build its styles from
 * the result, which is why the components in this library split static layout into
 * `StyleSheet.create` and pass colour inline.
 *
 *   <ThemeProvider>                          baseline M3, follows the OS light/dark setting
 *   <ThemeProvider theme="periwinkle">           a brand scheme, follows the OS setting
 *   <ThemeProvider theme="periwinkle" mode="dark">   pinned
 *   <ThemeProvider theme="periwinkle" contrast="high">   MD3's high contrast level
 *   <ThemeProvider theme="periwinkle" variant="vibrant">   a scheme variant, generated from the theme's seed
 *   <ThemeProvider seed="#ff5722" variant="expressive">    ...or from any seed colour
 *   <ThemeProvider shape={{medium: 4}} typescale={{titleLarge: {fontFamily: 'Acme'}}}>   a brand's own corners and type
 *
 * `shape` replaces the steps it names; `typescale` is merged into each role it names. Like every other prop they apply
 * to this provider only: a nested one that leaves them out has the library's values, not the outer provider's. Declare
 * the objects outside the render (or memoise them), or every render of the parent re-renders the whole subtree.
 *
 * `variant` is one of tonalSpot (default, the catalogue's own scheme), neutral, vibrant, expressive,
 * fidelity, content, monochrome, rainbow, fruitSalad. It needs a seed: the named theme's, or `seed`; with
 * only a hand-built `scheme` there is nothing to generate from, so the variant is ignored. An unknown
 * variant or an invalid seed is reported once with console.warn and the default scheme is used.
 *
 * The variant engine (the vendored material-color-utilities) is loaded with `import()` the first time a
 * non-default variant is asked for, so a bundle that only uses the default does not pay for it. The first
 * render with a variant paints the default scheme, then re-renders when the engine arrives.
 *
 * An app that ships one brand and already holds its scheme does not need this provider at all: it
 * renders `<ThemeContext.Provider value={…}>` from `ThemeContext.jsx` and never bundles the catalogue.
 */

/**
 * The OS colour scheme, without importing from 'react-native'.
 *
 * RN's own `useColorScheme` would be the obvious call, but a bare `react-native` import cannot be
 * resolved by the in-browser bundler that renders this library's cards, and an unresolved import is
 * not a warning — the identifier is simply undefined at render. So the setting is read through the
 * APIs that exist in whichever runtime is actually present: RN puts `Appearance` on the global, the
 * web has `matchMedia`. Behaviour matches `useColorScheme` in both, including live changes.
 *
 * In an app that imports from 'react-native' anyway, swapping this for the real hook is one line.
 */
function useOsColorScheme() {
  const read = () => {
    const appearance = typeof globalThis !== 'undefined' && globalThis.Appearance;
    if (appearance && typeof appearance.getColorScheme === 'function') return appearance.getColorScheme();
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return null;
  };
  const [scheme, setScheme] = React.useState(read);
  React.useEffect(() => {
    const appearance = typeof globalThis !== 'undefined' && globalThis.Appearance;
    if (appearance && typeof appearance.addChangeListener === 'function') {
      const sub = appearance.addChangeListener(({colorScheme}) => setScheme(colorScheme));
      return () => sub && sub.remove && sub.remove();
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (e) => setScheme(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);
  return scheme;
}

/**
 * The OS contrast preference, in MD3's three levels.
 *
 * MD3 has standard / medium / high and the system exposes the user's choice; this project shipped only
 * standard, which means a user who had asked for more contrast got the same scheme as everyone else.
 * Read the same way as the colour scheme: `AccessibilityInfo` on device, `prefers-contrast` on the
 * web. `prefers-contrast: more` maps to high rather than medium because the web preference is binary —
 * a user who set it asked for the strong end, not the middle.
 */
function useOsContrast() {
  const read = () => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      if (window.matchMedia('(prefers-contrast: more)').matches) return 'high';
      if (window.matchMedia('(prefers-contrast: less)').matches) return 'reduced';
    }
    return 'standard';
  };
  const [level, setLevel] = React.useState(read);
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const more = window.matchMedia('(prefers-contrast: more)');
    const less = window.matchMedia('(prefers-contrast: less)');
    const onChange = () => setLevel(more.matches ? 'high' : less.matches ? 'reduced' : 'standard');
    more.addEventListener('change', onChange);
    less.addEventListener('change', onChange);
    return () => { more.removeEventListener('change', onChange); less.removeEventListener('change', onChange); };
  }, []);
  return level;
}


/**
 * The mode the CASCADE has already resolved, on web.
 *
 * The two halves of this system have to agree, and "absent on both" is not enough to make them agree,
 * because their fallbacks differ: with no `data-theme` the CSS resolves to `:root`, which is the LIGHT
 * baseline unconditionally, while an absent `mode` here falls through to the OS. On a dark-OS machine
 * that produced the exact inverse of the bug it was meant to fix — dark-palette components
 * (`#d0bcff` labels, `#cac4d0` icons) on a light page.
 *
 * So on web the cascade wins: whatever `--md-sys-color-surface` computes to IS the mode, whether that
 * came from `:root`, a host page's `[data-theme="dark"]`, or a brand scope. One source of truth, and a
 * template dropped into a themed host follows it without being told. Off web there is no cascade and
 * this returns null, leaving the OS reader in charge, which is correct on device.
 *
 * Read from `documentElement` rather than from a probe inside this provider, and that is deliberate
 * rather than lazy: the only time the cascade is consulted at all is when no `mode` was passed, and a
 * template that sets an inner scope always passes one alongside it. The remaining case — no scope of our
 * own, inheriting a host's — is a document-level question by definition.
 *
 * The polling is the load-order half, and it is not defensive: `ds-base.js` appends `styles.css` as a
 * `<link>`, which applies ASYNCHRONOUSLY, so at mount `getPropertyValue` returns "" and a single read
 * falls through to the OS permanently. That is not a hypothetical — it shipped, and it produced the
 * inverse of the bug this function exists to fix: dark-palette components (`#d0bcff` labels) on a light
 * page, because the OS was dark and the cascade never got a second chance to speak. A MutationObserver
 * does not rescue it either: a stylesheet finishing load mutates no attribute. So the read repeats each
 * frame until the variable resolves, then stops.
 */
function useCascadeMode() {
  const read = React.useCallback(() => {
    if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') return null;
    if (typeof document === 'undefined' || !document.documentElement) return null;
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface').trim();
    if (!raw) return null;
    // Tone, not a name: surface is a hex in every one of the 100 schemes, and a dark scheme's surface
    // sits far below the midpoint in every one of them.
    const m = raw.match(/^#([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const lin = (v) => { v = (v / 255); return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
    return L < 0.18 ? 'dark' : 'light';
  }, []);
  const [cascade, setCascade] = React.useState(read);
  React.useEffect(() => {
    let alive = true;
    let frame = null;
    /* Bounded at 120 frames (~2s at 60fps). A page that has not resolved the variable by then has no
       design-system stylesheet at all, and the OS fallback is the right answer for it. */
    let tries = 0;
    const settle = () => {
      if (!alive) return;
      const v = read();
      if (v) { setCascade(v); return; }
      if (++tries > 120) return;
      frame = requestAnimationFrame(settle);
    };
    settle();
    let obs = null;
    if (typeof MutationObserver === 'function' && typeof document !== 'undefined') {
      // A host can flip its scope at any time; so can this project's own theme tweak.
      obs = new MutationObserver(() => { const v = read(); if (v) setCascade(v); });
      obs.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'class', 'style'], subtree: true});
    }
    return () => { alive = false; if (frame) cancelAnimationFrame(frame); if (obs) obs.disconnect(); };
  }, [read]);
  return cascade;
}

/**
 * Every prop is optional.
 *
 * @typedef {object} ThemeProviderProps
 * @property {string|undefined} [theme] a catalogue slug; without it the baseline scheme
 * @property {{light: Record<string, string>, dark: Record<string, string>}|undefined} [scheme] a hand-built scheme
 * @property {'light'|'dark'|undefined} [mode] pins the mode; without it the cascade, then the OS
 * @property {'reduced'|'standard'|'medium'|'high'|string|undefined} [contrast] pins the contrast level; without it the OS
 * @property {'tonalSpot'|'neutral'|'vibrant'|'expressive'|'fidelity'|'content'|'monochrome'|'rainbow'|'fruitSalad'|string|undefined} [variant] scheme variant, default tonalSpot
 * @property {string|undefined} [seed] seed colour for a variant (#rgb or #rrggbb); defaults to the theme's own seed
 * @property {Partial<typeof tokens.shape>|undefined} [shape] corner radius steps to replace, in dp
 * @property {Partial<Record<keyof typeof tokens.typescale, Omit<import('react-native').TextStyle, 'fontWeight'> & {fontWeight?: import('react-native').TextStyle['fontWeight'] | (string & {})}>>|undefined} [typescale] text styles merged into the named type roles
 * @property {import('react').ReactNode|undefined} [children]
 */

/** @param {ThemeProviderProps} props */
export function ThemeProvider({theme, scheme, mode, contrast, variant, seed, shape, typescale, children}) {
  const os = useOsColorScheme();
  const cascade = useCascadeMode();
  const osContrast = useOsContrast();
  /* Precedence: an explicit `mode` pins, then the cascade this subtree actually sits in (web), then the
     OS (device). Light last, because the reader can return null before the OS answers and treating null
     as dark would flash the wrong scheme. */
  const resolved = mode || cascade || (os === 'dark' ? 'dark' : 'light');
  // Same contract for contrast: an explicit prop pins, otherwise the OS preference decides.
  const level = contrast || osContrast;
  const reducedMotion = useReducedMotion();

  /* The variant engine is pay-per-use: when this render asks for something only it can answer (a non-default
     variant, or status roles on a scheme that lacks them) it is imported once, and the render repeats. */
  const [engineReady, setEngineReady] = React.useState(isEngineReady);
  const wantsEngine = React.useMemo(() => {
    const b = scheme ? scheme[resolved] : theme && allThemes[theme] ? allThemes[theme][resolved] : palette[resolved];
    const cs = scheme ? null : theme && allThemes[theme] ? themeMeta[theme]?.seed || null : BASELINE_SEED;
    return needsEngine({base: b, mode: resolved, level, variant, seed, catalogueSeed: cs});
  }, [theme, scheme, resolved, level, variant, seed, engineReady]);
  React.useEffect(() => {
    if (!wantsEngine || engineReady) return undefined;
    let alive = true;
    loadVariantEngine().then(() => alive && setEngineReady(true), () => {});
    return () => { alive = false; };
  }, [wantsEngine, engineReady]);

  const value = React.useMemo(() => {
    /* Three ways in, cheapest first.

       `scheme` takes a scheme object directly. `theme` takes a slug and resolves it from the full
       catalogue — convenient, and the right call for a runtime picker. Neither: baseline M3.

       Note that choosing `scheme` here does NOT spare the catalogue: this module imports it
       statically. An app that wants one brand without the other 99 provides through
       `ThemeContext.jsx` directly and does not import this module. */
    const base = scheme
      ? scheme[resolved]
      : theme && allThemes[theme]
      ? allThemes[theme][resolved]
      : palette[resolved];
    /* Everything past choosing `base` lives in `resolve.js`, which the unit tests call without React: the
       contrast re-derivation (only a non-standard level pays for it; standard hands back the authored
       scheme untouched), the variant generator, and the status roles. */
    const catalogueSeed = scheme ? null : theme && allThemes[theme] ? themeMeta[theme]?.seed || null : BASELINE_SEED;
    const adjusted = resolveColors({base, mode: resolved, level, variant, seed, catalogueSeed});
    return {
      ...tokens,
      shape: overrideShape(tokens.shape, shape),
      typescale: overrideTypescale(tokens.typescale, typescale),
      colors: adjusted,
      mode: resolved,
      contrastLevel: level || 'standard',
      motion: {...tokens.motion, reduced: reducedMotion},
      variant: variant || 'tonalSpot',
      themeSlug: theme || null,
      themeName: theme && allThemes[theme] ? themeMeta[theme]?.name || theme : 'Material Design 3',
    };
  }, [theme, scheme, resolved, level, variant, seed, shape, typescale, reducedMotion, engineReady]);

  const cssVars = React.useMemo(() => {
    if (!IS_WEB) return null;
    const v = {display: 'contents', colorScheme: value.mode};
    for (const [k, c] of Object.entries(value.colors || {})) if (typeof c === 'string') v[roleVar(k)] = c;
    return v;
  }, [value]);
  const tree = <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
  return cssVars ? <div style={cssVars} data-md-theme={value.themeSlug || 'baseline'} data-md-mode={value.mode}>{tree}</div> : tree;
}

/* Re-exported from `ThemeContext.jsx`, once each. The module used to declare `export const
   ThemeContext` AND end with `export {ThemeContext}` — a duplicate export, which is a syntax error
   for any ES module bundler (Metro, esbuild); only the in-browser card loader tolerated it. */
export {ThemeContext, useTheme};
