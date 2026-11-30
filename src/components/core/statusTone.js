/** Which theme roles a StatusPill tone draws with, free of React so it can be unit tested. */
export const STATUS_TONES = ['neutral', 'success', 'warning', 'error', 'info'];

const ROLES = {
  neutral: {container: 'surfaceContainerHighest', content: 'onSurface'},
  success: {container: 'successContainer', content: 'onSuccessContainer'},
  warning: {container: 'warningContainer', content: 'onWarningContainer'},
  error: {container: 'errorContainer', content: 'onErrorContainer'},
  info: {container: 'infoContainer', content: 'onInfoContainer'},
};

/** Container and content role names for a tone. An unknown tone falls back to neutral. */
export function statusRoles(tone) {
  return ROLES[tone] || ROLES.neutral;
}

/**
 * The accessible name of a pill: the label itself, or the override when it still contains the label.
 * An override that drops the visible words would break "label in name" (WCAG 2.5.3), so it is ignored.
 */
export function statusName(label, override) {
  const o = typeof override === 'string' ? override.trim() : '';
  if (!o) return label;
  return o.toLowerCase().includes(String(label).toLowerCase()) ? o : label;
}
