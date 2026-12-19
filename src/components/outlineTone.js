/**
 * Outline styles for an outlined control: Button and IconButton, and the outlined FileUpload and TimeSlotPicker.
 *
 * Disabled follows the M3 tones (#210): the outline is onSurface at the disabled-container opacity
 * (12%) and the content, styled by the caller, is onSurface at 38%. RN has no colour-mix(), so the
 * 12% goes on a sibling layer that redraws the border, never on the root: fading the root would
 * multiply with the content's own 38% and land the label near 19%.
 *
 * The root keeps a transparent border of the same width so a disabled button is the same size as an
 * enabled one, and the layer is inset by -width because absolute children are placed inside the
 * border. Both come from `width`, so they cannot drift apart. `width` is returned too, so the caller's
 * TouchTarget inset reads the same number instead of a hard-coded 1.
 */
export function outlineStyles({disabled, border, radius, onSurface, disabledContainer, width = 1}) {
  if (!disabled) return {width, root: {borderWidth: width, borderColor: border}, layer: null};
  return {
    width,
    root: {borderWidth: width, borderColor: 'transparent'},
    layer: {
      position: 'absolute', top: -width, start: -width, end: -width, bottom: -width,
      borderWidth: width, borderColor: onSurface, borderRadius: radius, opacity: disabledContainer,
    },
  };
}
