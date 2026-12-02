/**
 * Hit-target measurement for browser tests (story `play` functions and the audit script).
 *
 * `measureHitTarget` walks outward from the centre of a control, one CSS pixel at a time, asking the
 * browser which element is under each point (`document.elementFromPoint`), and stops at the first point
 * that is not the control or one of its descendants. What it returns is what a finger or a mouse really
 * gets, not what the styles say: it covers the invisible `TouchTarget` child, a padded wrapper and a
 * neighbour painted over the edge alike. `findStolenPresses` is the other half: it probes the inside of
 * every control and reports any point where another control answers, which is how an extended target
 * that grew into a neighbour shows up.
 *
 * Both functions only use the DOM, so they run in a Vitest browser story and, through
 * `fn.toString()`, inside a Playwright `page.evaluate`.
 */

export const MIN_HIT = 48;

/** Selector for what a person can press, focus or drag. Nested matches are collapsed by `controlsIn`. */
export const CONTROL_SELECTOR = [
  'button', 'a[href]', 'input:not([type=hidden])', 'select', 'textarea', 'summary',
  '[role=button]', '[role=link]', '[role=checkbox]', '[role=switch]', '[role=radio]', '[role=tab]',
  '[role=slider]', '[role=menuitem]', '[role=menuitemradio]', '[role=menuitemcheckbox]', '[role=option]',
  '[role=combobox]', '[role=spinbutton]', '[role=textbox]', '[tabindex="0"]',
].join(',');

/**
 * The enabled, visible controls under `root`, without a control nested in another.
 * @param {ParentNode} [root]
 */
export function controlsIn(root = document) {
  const all = Array.from(root.querySelectorAll(CONTROL_SELECTOR));
  return all.filter((el) => {
    if (el.closest('[aria-hidden=true]')) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    let p = el.parentElement;
    while (p) {
      if (all.includes(p)) return false;
      p = p.parentElement;
    }
    return true;
  });
}

/**
 * Whether a press on `h` is a press on `el`: `h` is the control or inside it, or it is the invisible target
 * (`data-md-touch-target`) of the control or of a wrapper whose only control is `el` (a text input cannot
 * hold a child, so its target hangs off the wrapper that hands the press to it).
 * @param {Element} el
 * @param {Element | null} h
 */
export function answersFor(el, h, x, y) {
  if (!h) return false;
  if (h === el || el.contains(h)) return true;
  /* A dial touch surface (`data-md-dial-surface`) answers a press with the nearest `data-md-dial-tick` of its host. */
  const surface = h.closest('[data-md-dial-surface]');
  if (surface && x !== undefined) {
    const ticks = Array.from(surface.parentElement.querySelectorAll('[data-md-dial-tick]'));
    if (!ticks.includes(el)) return false;
    let best = null;
    let bestD = Infinity;
    for (const t of ticks) {
      const r = t.getBoundingClientRect();
      const d = (r.left + r.width / 2 - x) ** 2 + (r.top + r.height / 2 - y) ** 2;
      if (d < bestD) { bestD = d; best = t; }
    }
    return best === el;
  }
  const host = h.closest('[data-md-touch-target]')?.parentElement;
  if (!host || !host.contains(el)) return false;
  const inside = host.querySelectorAll(CONTROL_SELECTOR);
  return inside.length === 1 && inside[0] === el;
}

/**
 * Size of the area that answers presses for `el`, in CSS px, plus the reach past each visual edge.
 * Returns `null` when the centre of the control is covered by something else.
 * @param {Element} el
 * @param {{limit?: number}} [opts] `limit`: stop walking this far past the edge
 */
export function measureHitTarget(el, opts = {}) {
  const limit = opts.limit ?? 64;
  el.scrollIntoView({block: 'center', inline: 'center'});
  const rect = el.getBoundingClientRect();
  /* A point is inside a box when `top <= y < bottom`, so the whole pixels it answers for run from the
     ceiling of each start edge to the ceiling of each end edge; a box on a half pixel would otherwise read a pixel too tall. */
  const r = {
    left: Math.ceil(rect.left), right: Math.ceil(rect.right),
    top: Math.ceil(rect.top), bottom: Math.ceil(rect.bottom),
  };
  const cx = (r.left + r.right) / 2;
  const cy = (r.top + r.bottom) / 2;
  const owns = (x, y) => answersFor(el, document.elementFromPoint(x, y), x, y);
  if (!owns(cx, cy)) return null;
  /* Probe the first pixel past each rounded edge, then the next, at whole-pixel coordinates (a point on a
     half pixel is rounded by the browser, which made one side read a pixel more than the other). */
  const reach = (x0, y0, dx, dy) => {
    let k = 0;
    while (k < limit && owns(x0 + dx * k, y0 + dy * k)) k += 1;
    return k;
  };
  const x = Math.round(cx);
  const y = Math.round(cy);
  const top = reach(x, r.top - 1, 0, -1);
  const bottom = reach(x, r.bottom, 0, 1);
  const left = reach(r.left - 1, y, -1, 0);
  const right = reach(r.right, y, 1, 0);
  return {
    visual: {width: rect.width, height: rect.height},
    reach: {top, bottom, left, right},
    width: r.right - r.left + left + right,
    height: r.bottom - r.top + top + bottom,
  };
}

/**
 * Controls whose own surface (centre and four corners inset 3px) is answered by another control.
 * An empty list means no extended target covers another control.
 * @param {ParentNode} [root]
 */
export function findStolenPresses(root = document) {
  const name = (e) => e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 30) || e.tagName;
  const stolen = [];
  for (const el of controlsIn(root)) {
    el.scrollIntoView({block: 'center', inline: 'center'});
    const r = el.getBoundingClientRect();
    const inset = Math.min(3, r.width / 4, r.height / 4);
    const pts = [
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.left + inset, r.top + inset], [r.right - inset, r.top + inset],
      [r.left + inset, r.bottom - inset], [r.right - inset, r.bottom - inset],
    ];
    for (const [x, y] of pts) {
      const h = document.elementFromPoint(x, y);
      if (!h || answersFor(el, h, x, y)) continue;
      const other = h.closest(CONTROL_SELECTOR);
      /* A transparent rounded corner of the control's own box may show what is under it; only another control counts. */
      if (other && other !== el && !other.contains(el)) {
        stolen.push({victim: name(el), by: name(other)});
        break;
      }
    }
  }
  return stolen;
}
