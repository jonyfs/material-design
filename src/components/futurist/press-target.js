/** True when a keyboard press began on (or inside) a disabled control, which must not spring the row. */
export function isDisabledTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return !!target.closest('[aria-disabled="true"], [disabled]');
}
