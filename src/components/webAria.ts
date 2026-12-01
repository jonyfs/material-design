/**
 * react-native-web 0.21 does not turn `accessibilityState` into `aria-*`, so selected, checked,
 * expanded, busy and disabled state is invisible to a web screen reader. Spread this next to the
 * native props, through `webProps`: `<Pressable accessibilityState={s} {...webProps(webAria(s))} />`.
 * Undefined entries are omitted so a state that was not given is never announced.
 */
export type WebAriaState = {
  selected?: boolean;
  checked?: boolean | 'mixed';
  expanded?: boolean;
  disabled?: boolean;
  busy?: boolean;
  pressed?: boolean | 'mixed';
  current?: boolean | 'page' | 'step' | 'location' | 'date' | 'time';
  haspopup?: 'menu' | 'listbox' | 'dialog' | boolean;
};

const KEYS: [keyof WebAriaState, string][] = [
  ['selected', 'aria-selected'],
  ['checked', 'aria-checked'],
  ['expanded', 'aria-expanded'],
  ['disabled', 'aria-disabled'],
  ['busy', 'aria-busy'],
  ['pressed', 'aria-pressed'],
  ['current', 'aria-current'],
  ['haspopup', 'aria-haspopup'],
];

export function webAria(state: WebAriaState): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, attr] of KEYS) {
    const v = state[k];
    if (v === undefined || (k === 'current' && v === false)) continue;
    out[attr] = v;
  }
  return out;
}
