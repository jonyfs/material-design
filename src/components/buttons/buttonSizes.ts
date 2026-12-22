/**
 * The M3 Expressive size table shared by Button, ToggleButton and both halves of SplitButton. One copy, because
 * ToggleButton's own copy had drifted from Button's (#354).
 *
 * `height` is a minimum: a label that wraps, or a large system text size, grows the button. `label` names the
 * type-scale role, so a theme's own `typescale` reaches every button; the size, line height, weight and letter
 * spacing all come from it.
 *
 * `square` is the corner of the square shape and `pressed` the one either shape tightens to under a press, from the
 * M3 button tokens (`ContainerShapeSquare`, `PressedContainerShape`).
 */
export type ButtonSize = 'xs' | 's' | 'm' | 'l' | 'xl';
type LabelRole = 'labelLarge' | 'titleMedium' | 'headlineSmall' | 'headlineLarge';
type CornerRole = 'small' | 'medium' | 'large' | 'extraLarge';
export type ButtonSizeSpec = {height: number; paddingHorizontal: number; gap: number; icon: number; label: LabelRole; square: CornerRole; pressed: CornerRole};

export const BUTTON_SIZES: Record<ButtonSize, ButtonSizeSpec> = {
  xs: {height: 32, paddingHorizontal: 12, gap: 4, icon: 16, label: 'labelLarge', square: 'medium', pressed: 'small'},
  s: {height: 40, paddingHorizontal: 16, gap: 8, icon: 18, label: 'labelLarge', square: 'medium', pressed: 'small'},
  m: {height: 56, paddingHorizontal: 24, gap: 8, icon: 20, label: 'titleMedium', square: 'large', pressed: 'medium'},
  l: {height: 96, paddingHorizontal: 48, gap: 12, icon: 32, label: 'headlineSmall', square: 'extraLarge', pressed: 'large'},
  xl: {height: 136, paddingHorizontal: 64, gap: 16, icon: 40, label: 'headlineLarge', square: 'extraLarge', pressed: 'large'},
};

/** The chevron and side padding of SplitButton's trailing half, from the M3 split button tokens. The height is not
 * repeated here: both halves read it from `BUTTON_SIZES`. */
export const SPLIT_TRAILING: Record<ButtonSize, {icon: number; paddingHorizontal: number}> = {
  xs: {icon: 22, paddingHorizontal: 13},
  s: {icon: 22, paddingHorizontal: 13},
  m: {icon: 26, paddingHorizontal: 15},
  l: {icon: 38, paddingHorizontal: 29},
  xl: {icon: 50, paddingHorizontal: 43},
};

/** The sideways cap of a square icon button's extended target, for `useSlop`. Each side takes 4dp at most, half the
 * 8dp between icon buttons, except below 40dp, where it takes what the 48dp minimum needs. The vertical reach has no
 * cap: it follows the text size. */
export function iconButtonCap(size: number): {x: number} {
  return {x: Math.max(4, Math.ceil((48 - size) / 2))};
}
