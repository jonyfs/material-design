/**
 * The React Native seam.
 *
 * Every component imports its primitives from here instead of from `react-native`, so one file owns
 * the platform boundary. On device and on the web (react-native-web) this re-exports the real
 * primitives and adds the four accessibility hooks that React Native itself does not provide.
 */
export * from 'react-native';
export {
  prefersReducedMotion,
  useReducedMotion,
  useModalFocus,
  useParentBackground,
  useRovingFocus,
} from './a11y';
