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
