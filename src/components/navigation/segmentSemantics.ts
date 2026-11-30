/**
 * What one segment tells assistive technology. Single-select is a radio group (`radio` with
 * `aria-checked`). Multi-select is a set of independent toggles: `button` with `aria-pressed`, the
 * owner's decision on #56. `aria-checked` is not valid on a button and `aria-pressed` is not valid
 * on a radio, so each mode publishes exactly one of them.
 */
export function segmentSemantics(multiSelect: boolean, on: boolean) {
  return multiSelect
    ? {role: 'button' as const, checked: undefined, pressed: on}
    : {role: 'radio' as const, checked: on, pressed: undefined};
}
