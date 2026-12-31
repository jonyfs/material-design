/**
 * The React Native seam.
 *
 * Every component imports its primitives from here instead of from `react-native`, so one file owns
 * the platform boundary. On device and on the web (react-native-web) this re-exports the real
 * primitives and adds the four accessibility hooks that React Native itself does not provide.
 *
 * `Text` and `TextInput` are the one exception to "pure re-export": they are the real components with the theme's
 * `typeface.plain` put under the caller's style (see `rnText.tsx` and ADR 0001). The explicit export below takes
 * precedence over the star export.
 *
 * `Pressable` is the third: on device it reports keyboard focus to its render functions (see `rnPressable.tsx`).
 */
import * as ReactNative from 'react-native';
import React from 'react';

export * from 'react-native';
export {Text, TextInput} from './rnText';
export {Pressable} from './rnPressable';
export {
  prefersReducedMotion,
  returnTarget,
  useReducedMotion,
  useModalFocus,
  useParentBackground,
  useRovingFocus,
} from './a11y';

/* Read by name, so a bundle for react-native-web, which does not export it, still builds. */
const TEXT_ANCESTOR = 'unstable_TextAncestorContext';
/**
 * True under a `Text`. A device's `View` resets it, so text under that View inherits no style. react-native-web does not
 * export it and inherits through CSS, where it stays true.
 */
export const TextAncestor: React.Context<boolean> =
  (ReactNative as unknown as Record<string, React.Context<boolean> | undefined>)[TEXT_ANCESTOR] ?? React.createContext(true);
