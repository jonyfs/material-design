export type DialogRole = 'dialog' | 'alertdialog';

/** `alertdialog` only when asked for; anything else (including a stray value) is a plain `dialog`. */
export function dialogRole(role?: string): DialogRole {
  return role === 'alertdialog' ? 'alertdialog' : 'dialog';
}

/**
 * Web-only twin of `scrimA11y().hidden`. react-native-web 0.21 does not map `accessibilityElementsHidden`
 * (an iOS prop), so the hidden scrim reached the DOM with no `aria-hidden`. Spread on the scrim next to
 * the native prop; on device the extra prop is ignored.
 */
export function scrimWebProps(dismissLabel?: string): {'aria-hidden'?: true} {
  return dismissLabel ? {} : {'aria-hidden': true};
}

/**
 * The id the surface points `aria-describedby` at. A text body always describes the dialog; a custom
 * body (a form, a list) only does for an `alertdialog`, whose message is the point of the dialog.
 */
export function describedBy({role, textBody, hasBody, id}: {role?: string | undefined; textBody: boolean; hasBody: boolean; id: string}): string | undefined {
  if (!hasBody) return undefined;
  return textBody || role === 'alertdialog' ? id : undefined;
}

/**
 * How the scrim presents itself. It is a pointer target and hidden from the keyboard and assistive
 * technology, unless the caller names it with `dismissLabel`: then it is a named "dismiss" button in the
 * accessibility tree, reachable with a screen reader's own navigation. It stays out of the Tab order
 * (`tabIndex={-1}`) so the keyboard trap is unchanged; keyboard users dismiss with Escape.
 */
export function scrimA11y(dismissLabel?: string) {
  if (dismissLabel) {
    return {hidden: false as const, accessibilityLabel: dismissLabel, accessibilityRole: 'button' as const};
  }
  return {hidden: true as const, accessibilityLabel: undefined, accessibilityRole: undefined};
}
