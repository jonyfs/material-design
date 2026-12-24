import React from 'react';
import tokens, {palette} from './tokens';
import {withBrandTypescale} from './typeface.js';

/**
 * The theme context, without the catalogue.
 *
 * Components read the theme through this module and nothing else. It imports only `tokens.js` and
 * `typeface.js`, so an app that ships ONE brand can take the components and hand them a resolved scheme without its
 * bundler pulling the hundred schemes of `theme-schemes.js` or the colour engine behind
 * `contrast.js`. Those stay with `ThemeProvider.jsx`, which resolves a slug and a contrast level and
 * then provides through this same context — so every consumer of `ThemeProvider` keeps working, and
 * a consumer that already has a scheme provides it here directly.
 *
 * Why it was split: `ThemeProvider` accepted `scheme` so a one-brand app would "never pull the other
 * 99", but it imported `theme-schemes.js` statically at the top of the module, and a static import is
 * bundled whichever prop the caller passes. Moving `useTheme` here is what makes the `scheme` path
 * actually cheap.
 *
 * The context is exported under a capitalised name on purpose: the compiler only puts capitalised
 * exports on the window namespace, so card and UI-kit files read the theme with
 * `React.useContext(ThemeContext)`. Code that imports this module normally keeps using `useTheme()`.
 */
/** @type {React.Context<Theme | null>} The resolved theme, or null outside a provider (then `useTheme` falls back). */
export const ThemeContext = React.createContext(/** @type {Theme | null} */ (null));

/* Hoisted, not built per call: `useTheme` returns this when no provider is mounted, and a fresh
   object each time would break every consumer that puts the theme (or a slice of it) in a dependency
   array — the identity changes on every render even though nothing changed. */
export const FALLBACK_THEME = Object.freeze({
  ...tokens,
  colors: palette.light,
  mode: 'light',
  themeSlug: null,
  contrastLevel: 'standard',
  themeName: 'Material Design 3',
});

/**
 * The resolved theme, as TypeScript consumers see it. A comment only — nothing here runs.
 *
 * `typescale` is intersected with React Native's `TextStyle` because `tokens.js` is plain JS, so its
 * `fontWeight: '500'` infers as `string`, and `TextStyle` rejects `string` — although every weight in
 * the table is one RN accepts. The intersection narrows `string` to RN's own weight union, so a
 * `...typescale.labelLarge` spread type-checks in a strict app without a cast at every call site.
 *
 * @typedef {typeof tokens & {
 *   typescale: Record<keyof typeof tokens.typescale, import('react-native').TextStyle> & {brand?: import('react-native').TextStyle, mono?: import('react-native').TextStyle},
 *   colors: typeof palette.light,
 *   mode: 'light' | 'dark',
 *   themeSlug: string | null,
 *   contrastLevel: string,
 *   themeName: string,
 * }} Theme
 */

/**
 * Read the resolved theme. Returns `{colors, shape, typescale, elevation, motion, state, typeface,
 * mode, themeSlug, themeName}`.
 *
 * Falls back to the baseline light scheme when no provider is mounted, so a component rendered in
 * isolation (a test, a storybook entry) still paints rather than throwing.
 *
 * A consumer's own `typeface.brand` is already on the display, headline and title large entries of
 * `typescale` (see `withBrandTypescale`).
 *
 * @returns {Theme}
 */
export function useTheme() {
  return withBrandTypescale(React.useContext(ThemeContext) || FALLBACK_THEME);
}
