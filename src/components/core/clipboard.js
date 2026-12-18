/**
 * Copy text on the web, free of React so it can be unit tested. React Native has no built-in clipboard,
 * so on a device this returns false and the caller's `onCopy` does the copying.
 * `env` is injectable for tests; it defaults to the real globals.
 *
 * Order: the async Clipboard API (needs a secure context and a user gesture), then the legacy
 * `execCommand('copy')` on a temporary textarea, which still works on http pages and older browsers.
 *
 * @param {string} value
 * @param {{navigator?: any, document?: any}} [env]
 * @returns {Promise<boolean | null>} true: reached the clipboard; false: attempted and failed; null: no web
 *   clipboard exists here (a device), so nothing was attempted
 */
export async function copyText(value, env = globalThis) {
  const nav = env.navigator;
  const doc = env.document;
  if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(value);
      return true;
    } catch {
      /* permission denied or insecure context: try the legacy path */
    }
  }
  if (doc && typeof doc.createElement === 'function' && doc.body && typeof doc.execCommand === 'function') {
    /* `select()` moves focus into the textarea, and removing it drops focus to the body: a keyboard user who
       pressed the copy button would lose their place. Focus goes back to whatever had it. */
    const previous = doc.activeElement;
    const area = doc.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.opacity = '0';
    doc.body.appendChild(area);
    try {
      area.select();
      return !!doc.execCommand('copy');
    } catch {
      return false;
    } finally {
      doc.body.removeChild(area);
      if (previous && previous !== doc.body && typeof previous.focus === 'function') previous.focus({preventScroll: true});
    }
  }
  return null;
}

/**
 * Did the copy succeed? `web` is copyText's result. `result` is what `onCopy` returned (`'threw'` if it threw),
 * `hasOnCopy` says whether one was given.
 *   no onCopy: only a working web clipboard counts;
 *   onCopy returned false or threw: failed; returned true: succeeded;
 *   onCopy returned nothing: succeeded unless the web copy was attempted and failed. A callback that returns
 *     void cannot vouch for a copy that visibly failed; on a device (web === null) it is the only copy there is.
 */
export function copyOutcome(web, result, hasOnCopy) {
  if (!hasOnCopy) return web === true;
  if (result === false || result === 'threw') return false;
  if (result === true) return true;
  return web !== false;
}

/** The words for a copy state, spoken by the live region. Idle is silent so the region only changes on a result. */
export function copyAnnouncement(state, labels = {}) {
  if (state === 'copied') return labels.copied ?? 'Copied';
  if (state === 'failed') return labels.failed ?? 'Could not copy';
  return '';
}

/** The accessible name of the copy button: "Copy Support ID", or "Copy" with no label. */
export function copyButtonName(copyLabel = 'Copy', label) {
  return label ? `${copyLabel} ${label}` : copyLabel;
}
