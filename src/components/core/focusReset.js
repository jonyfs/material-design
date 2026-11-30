/**
 * Style that removes the browser's default focus outline from an inner text input.
 *
 * react-native-web does not reset `outline` on its TextInput, so Chromium draws its own blue focus box
 * inside the field. The Material field family draws the focus indication itself (the 3dp primary outline
 * or active indicator on the container), so the browser box is a second, off-spec ring on top of it.
 * Use it only on inputs whose container shows focus; a bare input must keep the browser ring.
 * Returns null off the web so native styles are unaffected.
 */
export function inputFocusReset(isWeb) {
  return isWeb ? {outlineStyle: 'none', outlineWidth: 0} : null;
}

/**
 * The caret colour on the web. `cursorColor` is a React Native (Android) prop that react-native-web
 * ignores, so the caret stayed on-surface; M3 colours it primary (error in the error state).
 */
export function inputCaret(isWeb, color) {
  return isWeb ? {caretColor: color} : null;
}
