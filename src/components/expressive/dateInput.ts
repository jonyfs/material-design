/** A real calendar date typed as `yyyy-mm-dd`: right shape, and it does not roll over (no 2026-02-30). */
export function isIsoDate(t: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(t) && !t.startsWith('0000') && !isNaN(Date.parse(t + 'T00:00:00Z')) && new Date(t + 'T00:00:00Z').toISOString().startsWith(t);
}

/**
 * The state of the typed-entry field. `invalid` only once the text is as long as a full date, so the
 * field does not shout at someone who is still typing. A `forced` error from the consumer wins.
 */
export function inputState(t: string, forced = false): 'empty' | 'typing' | 'valid' | 'invalid' {
  if (forced) return 'invalid';
  if (t === '') return 'empty';
  if (isIsoDate(t)) return 'valid';
  return t.length >= 10 ? 'invalid' : 'typing';
}

/** `onInvalid` is called once when the text becomes an invalid full-length date, then again only after it was valid or short in between. */
export function shouldNotifyInvalid(wasInvalid: boolean, isInvalid: boolean): boolean {
  return isInvalid && !wasInvalid;
}

/** What `isDayDisabled` says about typed text: the reason or `true` for a blocked real date, else `null`. Partial and impossible text is not asked about. */
export function blockedReason(t: string, isDayDisabled?: (date: string) => boolean | string | null | undefined): string | true | null {
  return (isIsoDate(t) && isDayDisabled?.(t)) || null;
}

/**
 * The selection that typed text leaves, or `null` for no change. Text that is not a whole real date (partial,
 * impossible or empty) clears the start, so the parent never holds a day the field no longer shows; a range keeps
 * its end. A start already cleared is not reported on every keystroke, only when the field is emptied. A blocked
 * date (`blocked`, from `blockedReason`) changes nothing: the field shows why it was refused.
 */
export function typedSelection(t: string, sel: {start: string | null; end: string | null}, blocked: string | true | null): {start: string | null; end: string | null} | null {
  if (blocked) return null;
  if (isIsoDate(t)) return {start: t, end: sel.end && t > sel.end ? null : sel.end};
  return t === '' || sel.start ? {start: null, end: sel.end} : null;
}
