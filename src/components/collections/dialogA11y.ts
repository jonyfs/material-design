export type DialogRole = 'dialog' | 'alertdialog';

/** `alertdialog` only when asked for; anything else (including a stray value) is a plain `dialog`. */
export function dialogRole(role?: string): DialogRole {
  return role === 'alertdialog' ? 'alertdialog' : 'dialog';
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
