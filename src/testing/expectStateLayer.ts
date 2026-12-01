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
};

type Rgba = number[];

/** Backgrounds of these elements, topmost first, composited over a white page. */
function paintedUnder(stack: Element[]): Rgba {
  return stack.reduceRight((under, n) => compositeOver(getComputedStyle(n).backgroundColor, under), [255, 255, 255, 1] as Rgba);
}

/** The surface a ring is read against: for an outward ring, what is painted just outside its outer edge (worst of four sides);
 *  for an inset ring (an ancestor clips the outward one) the host's own fill and its ancestors. */
function ringBackdrops(ring: Element): Rgba[] {
  if (ring.getAttribute('data-focus-ring') === 'inset') {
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

/** WCAG 2.4.7 / 1.4.11 / 2.4.13: after keyboard focus the host has its own ring, at least 2px wide and 3:1 against what it sits on. */
function expectFocusRing(host: Element) {
  const rings = findFocusRings(host);
  expect(rings.length).toBeGreaterThan(0);
  for (const ring of rings) {
    const s = getComputedStyle(ring);
    expect(parseFloat(s.borderTopWidth)).toBeGreaterThanOrEqual(2);
    const backdrops = ringBackdrops(ring);
    expect(backdrops.length).toBeGreaterThan(0);
    for (const under of backdrops) {
      expect(contrastRatio(compositeOver(s.borderTopColor, under), under)).toBeGreaterThanOrEqual(3);
    }
    /* One indicator only: the browser's own outline is off while the ring shows. */
    expect(getComputedStyle(host).outlineStyle === 'none' || parseFloat(getComputedStyle(host).outlineWidth) === 0).toBe(true);
  }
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
  await waitFor(() => expect(document.activeElement).toBe(host));
  await waitFor(() => near(layerOpacity(host), 0));
  expect(findFocusRings(host)).toHaveLength(0);
  host.blur();
}
