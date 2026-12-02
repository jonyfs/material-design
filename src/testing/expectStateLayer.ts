import {expect, userEvent, waitFor} from 'storybook/test';
import {state} from '../theme/tokens.js';
import {compositeOver, contrastRatio} from '../components/stateLayer-core.js';

/* The layer is the only descendant that is click-through (`pointer-events: none`), tinted and visible. */
export function findStateLayers(host: Element): Element[] {
  return [...host.querySelectorAll('*')].filter((n) => {
    const s = getComputedStyle(n);
    return s.pointerEvents === 'none' && s.position === 'absolute' && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && Number(s.opacity) > 0;
  });
}

function layerOpacity(host: Element): number {
  const hits = findStateLayers(host);
  return hits.length ? Math.max(...hits.map((n) => Number(getComputedStyle(n).opacity))) : 0;
}

export type StateLayerOptions = {
  /** Expected corner radius of the layer in px. Defaults to the host's own radius (the layer is shaped like its host). */
  radius?: number;
  /** Set false only where the M3 layer is meant to overhang the host (the Switch's 40dp circle around its handle). */
  contained?: boolean;
  /** Required with `contained: false`: the layer may overhang the host but must fit a box this many px wide and tall (Switch: 40)
   *  and stay centred inside the host. */
  maxSize?: number;
  /** Set true only for a roving-tabindex group (Tabs, SegmentedButton) where Tab never lands on every item: the host is
   *  then focused programmatically after key input. Without it, failing to reach the host with Tab fails the story. */
  programmaticFocus?: boolean;
  /** Set false only where a press moves focus away from the host (TextField's clear button returns focus to its input). */
  focusAfterClick?: boolean;
};

type Rgba = number[];

/** Backgrounds of these elements, topmost first, composited over a white page. */
function paintedUnder(stack: Element[]): Rgba {
  return stack.reduceRight((under, n) => compositeOver(getComputedStyle(n).backgroundColor, under), [255, 255, 255, 1] as Rgba);
}

type Box = {left: number; top: number; right: number; bottom: number};
const boxOf = (r: DOMRect): Box => ({left: r.left, top: r.top, right: r.right, bottom: r.bottom});

/** Where the ring really is, from its own geometry: 'outer' extends past the host's box on every side, 'inset' lies within it. */
function ringGeometry(ring: Element): 'outer' | 'inset' | 'other' {
  const h = boxOf((ring.parentElement as Element).getBoundingClientRect());
  const r = boxOf(ring.getBoundingClientRect());
  const e = 0.5;
  if (r.left <= h.left - 4.5 && r.top <= h.top - 4.5 && r.right >= h.right + 4.5 && r.bottom >= h.bottom + 4.5) return 'outer';
  if (r.left >= h.left - e && r.top >= h.top - e && r.right <= h.right + e && r.bottom <= h.bottom + e) return 'inset';
  return 'other';
}

/** True when some ancestor cuts the ring: a clipping property (overflow, clip-path, contain, content-visibility) whose box does not hold the ring. */
function ringIsClipped(ring: Element): boolean {
  const r = boxOf(ring.getBoundingClientRect());
  for (let n = ring.parentElement; n && n !== document.documentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    const clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.clipPath !== 'none' || /paint|content|strict/.test(cs.contain) || cs.contentVisibility !== 'visible';
    if (!clips) continue;
    const b = n.getBoundingClientRect();
    if (r.left < b.left - 0.5 || r.top < b.top - 0.5 || r.right > b.right + 0.5 || r.bottom > b.bottom + 0.5) return true;
  }
  return false;
}

/** The surface a ring is read against, decided by its geometry: outer, what is painted just outside its actual edge (worst of four
 *  sides); inset, the host's own fill and its ancestors. */
function ringBackdrops(ring: Element): Rgba[] {
  if (ringGeometry(ring) === 'inset') {
    const chain: Element[] = [];
    for (let n = ring.parentElement; n; n = n.parentElement) chain.push(n);
    return [paintedUnder(chain)];
  }
  const r = ring.getBoundingClientRect();
  const pts: [number, number][] = [
    [r.left - 2, r.top + r.height / 2], [r.right + 2, r.top + r.height / 2],
    [r.left + r.width / 2, r.top - 2], [r.left + r.width / 2, r.bottom + 2],
  ];
  return pts.filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight)
    .map(([x, y]) => paintedUnder(document.elementsFromPoint(x, y).filter((n) => n !== ring)));
}

/** Keyboard focus rings the host itself draws: click-through absolute descendants with a >= 2px border. */
function findFocusRings(host: Element): Element[] {
  return [...host.querySelectorAll('*')].filter((n) => {
    const s = getComputedStyle(n);
    return s.pointerEvents === 'none' && s.position === 'absolute' && parseFloat(s.borderTopWidth) >= 2 && s.borderTopStyle === 'solid';
  });
}

/**
 * WCAG 2.4.7 / 1.4.11 / 2.4.13: after keyboard focus some indicator is visible, and the ring the host draws is at least 2px wide and
 * 3:1 against what it is read against. Everything is judged from geometry and computed style, never from the ring's own attribute:
 * the attribute must agree with the geometry, a clipped ring must not have switched the browser outline off, and with the ring
 * showing unclipped the browser outline must be off (one indicator).
 */
export function expectFocusRing(host: Element, domFocus = true) {
  const rings = findFocusRings(host);
  expect(rings.length).toBeGreaterThan(0);
  const hs = getComputedStyle(host);
  const outlineVisible = hs.outlineStyle !== 'none' && parseFloat(hs.outlineWidth) > 0;
  for (const ring of rings) {
    const s = getComputedStyle(ring);
    expect(parseFloat(s.borderTopWidth)).toBeGreaterThanOrEqual(2);
    const geo = ringGeometry(ring);
    expect(geo).not.toBe('other');
    const mode = ring.getAttribute('data-focus-ring');
    if (mode === 'outer-visible') {
      /* Known visible: the ring is outward, nothing cuts it, it reads 3:1 on the surface outside it, and it is the only indicator. */
      expect(geo).toBe('outer');
      expect(ringIsClipped(ring)).toBe(false);
      for (const under of ringBackdrops(ring)) {
        expect(contrastRatio(compositeOver(s.borderTopColor, under), under)).toBeGreaterThanOrEqual(3);
      }
      if (domFocus) expect(outlineVisible).toBe(false);
    } else {
      /* Anything not proved visible keeps the browser outline: two indicators beat zero. */
      if (mode === 'inset') expect(geo).toBe('inset');
      /* A row that only the index marks active has no DOM focus, so no browser outline exists to keep: its ring must then be unclipped. */
      if (domFocus) expect(outlineVisible).toBe(true);
      else expect(ringIsClipped(ring)).toBe(false);
      if (!ringIsClipped(ring)) {
        for (const under of ringBackdrops(ring)) {
          expect(contrastRatio(compositeOver(s.borderTopColor, under), under)).toBeGreaterThanOrEqual(3);
        }
      }
    }
  }
}

/** For hosts under something that clips or distorts: focus by keyboard and require that the outline was NOT switched off and the ring is not 'outer-visible'. */
export async function expectOutlineKept(host: HTMLElement) {
  host.blur();
  await userEvent.keyboard('{Shift}');
  host.focus();
  await waitFor(() => expect(host.querySelector('[data-focus-ring]')).not.toBeNull());
  const ring = host.querySelector('[data-focus-ring]')!;
  expect(ring.getAttribute('data-focus-ring')).not.toBe('outer-visible');
  const hs = getComputedStyle(host);
  expect(hs.outlineStyle !== 'none' && parseFloat(hs.outlineWidth) > 0).toBe(true);
  host.blur();
}

/** The layer must sit inside the host element and be shaped like it, so moving it to a bigger or squarer box fails. */
function expectPlacement(host: Element, opts: StateLayerOptions) {
  const layers = findStateLayers(host);
  expect(layers.length).toBeGreaterThan(0);
  const box = host.getBoundingClientRect();
  const want = opts.radius ?? parseFloat(getComputedStyle(host).borderTopLeftRadius);
  for (const layer of layers) {
    const r = layer.getBoundingClientRect();
    if (opts.contained === false) {
      if (opts.maxSize === undefined) throw new Error('expectStateLayers: contained:false needs a maxSize bound');
      expect(r.width).toBeLessThanOrEqual(opts.maxSize + 0.5);
      expect(r.height).toBeLessThanOrEqual(opts.maxSize + 0.5);
      expect(r.left + r.width / 2).toBeGreaterThanOrEqual(box.left);
      expect(r.left + r.width / 2).toBeLessThanOrEqual(box.right);
      expect(r.top + r.height / 2).toBeGreaterThanOrEqual(box.top);
      expect(r.top + r.height / 2).toBeLessThanOrEqual(box.bottom);
    } else {
      expect(r.left).toBeGreaterThanOrEqual(box.left - 0.5);
      expect(r.top).toBeGreaterThanOrEqual(box.top - 0.5);
      expect(r.right).toBeLessThanOrEqual(box.right + 0.5);
      expect(r.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
    }
    expect(parseFloat(getComputedStyle(layer).borderTopLeftRadius)).toBeCloseTo(want, 0);
  }
}

/** Tabs from the top of the page until the host has focus, as a keyboard user would (a `:focus-visible` focus). */
async function tabTo(host: HTMLElement, programmaticFocus = false) {
  (document.activeElement as HTMLElement | null)?.blur();
  for (let i = 0; i < 60 && document.activeElement !== host; i++) await userEvent.tab();
  if (document.activeElement !== host && !programmaticFocus) {
    throw new Error('expectStateLayers: Tab never reached the host; pass {programmaticFocus: true} for a roving-tabindex group');
  }
  if (document.activeElement !== host) {
    /* A roving-tabindex group (Tabs, SegmentedButton) is entered once and then moved with the arrow keys, so Tab
       never lands on every item. Key input makes the focus keyboard focus all the same. */
    await userEvent.keyboard('{Shift}');
    host.focus();
  }
  await expect(document.activeElement).toBe(host);
}

/**
 * Asserts the M3 state layer of a control on the web: none at rest, `state.hover` while hovered,
 * `state.focus` while focused and `state.pressed` while pressed. Expected values come from the
 * tokens, so the assertion moves with them.
 */
export async function expectStateLayers(host: HTMLElement, opts: StateLayerOptions = {}) {
  const near = (got: number, want: number) => expect(got).toBeCloseTo(want, 2);
  await waitFor(() => near(layerOpacity(host), 0));
  await userEvent.hover(host);
  await waitFor(() => near(layerOpacity(host), state.hover));
  await userEvent.unhover(host);
  await waitFor(() => near(layerOpacity(host), 0));
  /* Keyboard focus (Tab) shows the focus layer; mouse focus must not keep it after release. */
  await tabTo(host, opts.programmaticFocus);
  await waitFor(() => near(layerOpacity(host), state.focus));
  await waitFor(() => expectFocusRing(host));
  expectPlacement(host, opts);
  host.blur();
  await waitFor(() => near(layerOpacity(host), 0));
  expect(findFocusRings(host)).toHaveLength(0);
  /* Pressing normally focuses the host, and `state.pressed` equals `state.focus` (0.10), so reading the layer
     then would pass with a broken press layer. Cancel the default of mousedown so the host is never focused
     while the button is down: the pointer is still over it, so a missing press layer would fall back to the
     hover value (0.08) and fail. */
  const keepBlurred = (e: Event) => e.preventDefault();
  host.addEventListener('mousedown', keepBlurred);
  try {
    await userEvent.pointer({keys: '[MouseLeft>]', target: host});
    await expect(document.activeElement).not.toBe(host);
    await waitFor(() => near(layerOpacity(host), state.pressed));
  } finally {
    host.removeEventListener('mousedown', keepBlurred);
  }
  await userEvent.pointer({keys: '[/MouseLeft]'});
  await userEvent.unhover(host);
  host.blur();
  /* A click focuses the host (react-native-web reports `focused` for it) but is not keyboard focus: once the
     pointer has left and the button is up the layer is gone. */
  await userEvent.click(host);
  await userEvent.unhover(host);
  if (opts.focusAfterClick !== false) await waitFor(() => expect(document.activeElement).toBe(host));
  await waitFor(() => near(layerOpacity(host), 0));
  expect(findFocusRings(host)).toHaveLength(0);
  host.blur();
}

export type FocusSweep = {outer: number; inset: number; unknown: number; total: number; share: number};

/**
 * Tabs through the first `max` focusable hosts that draw a focus ring, as a keyboard user would, and checks each one with
 * `expectFocusRing` (geometry, contrast, never zero indicators). Returns how many rings were outward-and-visible, so a screen
 * inside an AppShell (an `overflow: hidden` root) can pin that ordinary hosts keep the single outward ring.
 */
export async function sweepFocusRings(max = 30): Promise<FocusSweep> {
  await waitFor(() => expect(document.querySelectorAll('[role="button"], [role="tab"], a[href], button').length).toBeGreaterThan(8));
  (document.activeElement as HTMLElement | null)?.blur();
  await userEvent.keyboard('{Shift}');
  const seen = new Set<Element>();
  const sweep: FocusSweep = {outer: 0, inset: 0, unknown: 0, total: 0, share: 0};
  const visit = async (host: Element) => {
    seen.add(host);
    const ring = host.querySelector('[data-focus-ring]');
    if (!ring) return;
    await waitFor(() => expect(ring.getAttribute('data-focus-ring')).not.toBe('pending'));
    await waitFor(() => expectFocusRing(host));
    const mode = ring.getAttribute('data-focus-ring');
    sweep.total++;
    if (mode === 'outer-visible') sweep.outer++;
    else if (mode === 'inset') sweep.inset++;
    else sweep.unknown++;
  };
  for (let i = 0; i < max * 2 && sweep.total < max; i++) {
    await userEvent.tab();
    const host = document.activeElement;
    if (!host || host === document.body || seen.has(host)) continue;
    await visit(host);
    // A roving group (navigation drawer, rail, bar) is one Tab stop: arrow through its other destinations so each one is swept too.
    const list = host.closest('[role="navigation"]');
    if (list) {
      let cur: Element = host;
      for (let j = 0; j < 12 && sweep.total < max; j++) {
        await userEvent.keyboard('{ArrowDown}');
        const next = document.activeElement;
        if (!next || next === cur || seen.has(next) || next.closest('[role="navigation"]') !== list) break;
        await visit(next);
        cur = next;
      }
    }
  }
  sweep.share = sweep.total ? sweep.outer / sweep.total : 0;
  (document.activeElement as HTMLElement | null)?.blur();
  return sweep;
}

/**
 * For a row that is already keyboard-focused by the story (a listbox that moves focus with the arrow keys and closes on Tab, so
 * `expectStateLayers` cannot Tab to it): the focus layer shows at `state.focus`, with the keyboard ring, shaped like the row.
 */
export async function expectKeyboardFocusLayer(host: HTMLElement, opts: StateLayerOptions = {}) {
  await waitFor(() => expect(host).toHaveFocus());
  await waitFor(() => expect(layerOpacity(host)).toBeCloseTo(state.focus, 2));
  await waitFor(() => expectFocusRing(host));
  expectPlacement(host, opts);
}

/**
 * For rows that never show a focus layer from a Tab stop: none at rest, `state.hover` while hovered, `state.pressed` while pressed,
 * and the layer sits inside the row shaped like it. The press is released over the row; when the row's own action unmounts it the
 * final check is skipped.
 */
export async function expectPointerLayers(host: HTMLElement, opts: StateLayerOptions = {}) {
  const near = (got: number, want: number) => expect(got).toBeCloseTo(want, 2);
  await waitFor(() => near(layerOpacity(host), 0));
  await userEvent.hover(host);
  await waitFor(() => near(layerOpacity(host), state.hover));
  expectPlacement(host, opts);
  await userEvent.unhover(host);
  await waitFor(() => near(layerOpacity(host), 0));
  const keepBlurred = (e: Event) => e.preventDefault();
  host.addEventListener('mousedown', keepBlurred);
  try {
    await userEvent.pointer({keys: '[MouseLeft>]', target: host});
    await waitFor(() => near(layerOpacity(host), state.pressed));
  } finally {
    host.removeEventListener('mousedown', keepBlurred);
  }
  await userEvent.pointer({keys: '[/MouseLeft]'});
  await userEvent.unhover(host);
  /* The press focuses the host; that is pointer focus, which the layer ignores once the button is up (as in expectStateLayers). */
  if (document.activeElement === host) host.blur();
  /* As in expectStateLayers, a real click after the held press settles the press; the pointer has left and the click is not keyboard focus. */
  if (host.isConnected) {
    await userEvent.click(host);
    await userEvent.unhover(host);
    if (document.activeElement === host) host.blur();
  }
  if (host.isConnected) await waitFor(() => near(layerOpacity(host), 0));
}

/** What the ring of an active row is judged against: the surface the row sits on (its ancestors' fills, not the row's own). */
function surfaceAround(host: Element): Rgba {
  const chain: Element[] = [];
  for (let n = host.parentElement; n; n = n.parentElement) chain.push(n);
  return paintedUnder(chain);
}

/** The ring, the layer opacity and the contrast of the indicator against the surface the row sits on, as measured. */
export function measureActiveRow(host: HTMLElement) {
  const ring = findFocusRings(host)[0];
  const surface = surfaceAround(host);
  const fill = compositeOver(getComputedStyle(host).backgroundColor, surface);
  return {
    layer: layerOpacity(host),
    ring: ring ? getComputedStyle(ring).borderTopColor : null,
    ringContrast: ring ? contrastRatio(compositeOver(getComputedStyle(ring).borderTopColor, surface), surface) : 0,
    fillContrast: contrastRatio(fill, surface),
  };
}

/**
 * For the row a combobox marks active while DOM focus stays in its input (`aria-activedescendant`): driven by the active index, so the
 * row shows the focus layer at `state.focus` and a ring reading at least 3:1 (WCAG 1.4.11) against the surface the list sits on,
 * without `toHaveFocus`. Returns the measurement for the PR.
 */
export async function expectActiveRow(host: HTMLElement, opts: StateLayerOptions = {}) {
  await waitFor(() => expect(layerOpacity(host)).toBeCloseTo(state.focus, 2));
  await waitFor(() => expectFocusRing(host, false));
  expect(measureActiveRow(host).ringContrast).toBeGreaterThanOrEqual(3);
  expectPlacement(host, opts);
  return measureActiveRow(host);
}

/** The pointer is over a row the list has made active: no keyboard indicator, only the hover layer. */
export async function expectNoActiveIndicator(host: HTMLElement) {
  await waitFor(() => expect(layerOpacity(host)).toBeCloseTo(state.hover, 2));
  expect(findFocusRings(host).length).toBe(0);
}
