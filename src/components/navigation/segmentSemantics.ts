/**
 * What one segment tells assistive technology. Single-select is a radio group (`radio`); multi-select
 * is a checkbox group, on purpose: several segments can be on at once, which is what a checkbox set
 * says, and `aria-checked` is the valid state for both roles (`aria-pressed` is not valid on either).
 */
export function segmentSemantics(multiSelect: boolean, on: boolean) {
  return {role: multiSelect ? ('checkbox' as const) : ('radio' as const), checked: on};
}
