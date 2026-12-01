import {denseFontScale} from '../../fontScale.js';

export type ChipVariant = 'assist' | 'filter' | 'input' | 'suggestion';

/**
 * What a chip tells assistive technology. A filter chip is a toggle: `aria-pressed` on the web and
 * `selected` in the accessibility state on device, always present so "not selected" is announced too.
 * Any other variant publishes `selected` only when it is true (a chip drawn as selected must not be
 * announced as plain), and never `aria-pressed`, because it is not a toggle.
 */
export function chipSemantics(variant: ChipVariant, selected: boolean, disabled: boolean) {
  const toggle = variant === 'filter';
  return {
    state: {selected: toggle ? selected : selected || undefined, disabled},
    pressed: toggle ? selected : undefined,
  };
}

/**
 * The accessible name of the remove button. `removeLabel` is either the full name, or a function that
 * receives the chip label so a translation can put the word anywhere. Without it: `Remove <label>`.
 */
export function removeName(label: string, removeLabel?: string | ((label: string) => string)): string {
  if (typeof removeLabel === 'function') return removeLabel(label);
  if (typeof removeLabel === 'string' && removeLabel !== '') return removeLabel;
  return 'Remove ' + label;
}

/** Props of every chip label `Text`, whatever the variant or whether a close button follows: one line and the dense 2x font cap (docs/font-scale.md). */
export function chipLabelProps(_variant: ChipVariant, _closable: boolean) {
  return {numberOfLines: 1, ...denseFontScale};
}
