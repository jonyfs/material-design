/**
 * A DOM id for a tab or its panel. A raw key may hold a space or punctuation, which makes an invalid
 * id token (`aria-controls` and `aria-labelledby` split on whitespace). Every character outside
 * `[A-Za-z0-9]` becomes `_<hex>_`, so the result is valid and two different keys never collide
 * (`a b` and `a_b` stay distinct because `_` itself is encoded; `-` is encoded too because it is the joiner,
 * so `a` + `b-tab-c` and `a-tab-b` + `c` stay distinct).
 */
export function tabDomId(idPrefix: string, part: 'tab' | 'panel', key: string): string {
  const enc = (s: string) => s.replace(/[^A-Za-z0-9]/g, (c) => `_${c.codePointAt(0)!.toString(16)}_`);
  return `${enc(idPrefix)}-${part}-${enc(key)}`;
}

/** The attributes of the panel a tab controls (web). Pure, so the id contract is unit-tested. */
export function tabPanelAttrs(idPrefix: string, key: string) {
  return {
    role: 'tabpanel',
    id: tabDomId(idPrefix, 'panel', key),
    'aria-labelledby': tabDomId(idPrefix, 'tab', key),
  };
}

/**
 * Where the active indicator goes, as a LOGICAL offset.
 *
 * `onLayout` reports `x` from the physical left edge of the bar in both directions (in RTL the first
 * tab sits at the right, so its x is large). A style `left` is not physical on native: with
 * `I18nManager.isRTL` React Native swaps `left` to `start`, so `left: x` would be measured from the
 * RIGHT edge and the indicator would land on the mirrored tab. `start` is never swapped, so the offset
 * must be measured from the start edge: `x` in LTR, `barWidth - x - width` in RTL.
 */
export function indicatorPosition(o: {x: number; width: number; barWidth: number; variant: 'primary' | 'secondary'; rtl: boolean}): {start: number; width: number} {
  const w = o.variant === 'primary' ? 32 : o.width;
  const physical = o.variant === 'primary' ? o.x + o.width / 2 - 16 : o.x;
  return {start: o.rtl ? o.barWidth - physical - w : physical, width: w};
}

/**
 * The COMPLETE style of the active indicator: shape, logical `start` offset (never `left`/`right`) and colour. Tabs applies exactly
 * this object to the indicator, and the only thing it adds is the `indicatorTravel` transform, which is the identity at rest,
 * so the unit tests on the two results are the guard.
 */
export function indicatorStyle(o: {x: number; width: number; barWidth: number; variant: 'primary' | 'secondary'; rtl: boolean; color: string}) {
  return {
    position: 'absolute' as const, bottom: 0, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3,
    backgroundColor: o.color,
    ...indicatorPosition(o),
  };
}

export type TabBox = {x: number; width: number};

/**
 * How far the active indicator is from its resting place (`indicatorStyle`) while an animated tab index travels to
 * `active`: `translateX` between tab centres and `scaleX` between tab widths, as `interpolate` ranges over the index.
 * At `active` they are 0 and 1, so the resting place never depends on the animation, and a new measurement moves the
 * indicator at once instead of sliding it. `x` from `onLayout` and `translateX` are both physical, so right to left
 * needs no sign. Undefined while the active tab is not measured.
 */
export function indicatorTravel(tabs: Array<TabBox | undefined>, active: number, variant: 'primary' | 'secondary'): {inputRange: number[]; translateX: number[]; scaleX: number[]} | undefined {
  const rest = tabs[active];
  if (!rest) return undefined;
  const inputRange: number[] = [], translateX: number[] = [], scaleX: number[] = [];
  tabs.forEach((t, i) => {
    if (!t) return;
    inputRange.push(i);
    translateX.push(t.x + t.width / 2 - (rest.x + rest.width / 2));
    scaleX.push(variant === 'primary' || !(rest.width > 0) ? 1 : t.width / rest.width);
  });
  if (inputRange.length === 1) return {inputRange: [active, active + 1], translateX: [0, 0], scaleX: [1, 1]}; // a range needs two points
  return {inputRange, translateX, scaleX};
}

/**
 * Where to scroll a tab strip so a tab is in view, or undefined when it already is. All in dp from the physical left
 * edge of the strip's content. The tab comes in by the shorter way, with up to `peek` of its neighbour showing, so the
 * strip still looks scrollable. A tab wider than the strip shows its left end.
 */
export function revealOffset(o: {x: number; width: number; offset: number; viewport: number; content: number; peek: number}): number | undefined {
  const max = o.content - o.viewport;
  if (!(o.viewport > 0) || !(max > 0)) return undefined;
  const end = o.x + o.width;
  if (o.x >= o.offset && end <= o.offset + o.viewport) return undefined;
  const peek = Math.max(0, Math.min(o.peek, (o.viewport - o.width) / 2));
  const to = o.x < o.offset || o.width > o.viewport ? o.x - peek : end + peek - o.viewport;
  return Math.max(0, Math.min(max, to));
}

/**
 * Whether the bar is laid out right to left, read from where the tabs actually landed: in a row, the
 * first tab sits left of the last in LTR and right of it in RTL. This is the direction the indicator
 * has to match, and it holds whichever way the direction was set (`I18nManager`, a `dir` attribute, a
 * mirrored parent), unlike the `I18nManager.isRTL` flag alone. With fewer than two measured tabs the
 * fallback decides, and it does not matter for one tab (it spans the bar).
 */
export function inferRtl(xs: Array<number | undefined>, fallback: boolean): boolean {
  const first = xs[0], last = xs[xs.length - 1];
  if (xs.length < 2 || first === undefined || last === undefined || first === last) return fallback;
  return first > last;
}

/**
 * Index step for an arrow key: ArrowRight is +1 in LTR and -1 in RTL (WAI-ARIA tabs), ArrowLeft the
 * opposite, anything else 0. The direction is the computed DOM `direction` of the tablist when known
 * (exact on web, wherever it was set: `dir`, CSS, a mirrored ancestor); otherwise it is inferred from
 * where the tabs landed, and with one or no measured tab that falls back to `I18nManager.isRTL`.
 * Layout inference alone is not enough: a single tab or tabs not yet measured give no signal.
 */
export function tabArrowStep(key: string, o: {domDirection?: string | undefined; xs: Array<number | undefined>; flag: boolean}): number {
  if (key !== 'ArrowRight' && key !== 'ArrowLeft') return 0;
  const rtl = o.domDirection === 'rtl' ? true : o.domDirection === 'ltr' ? false : inferRtl(o.xs, o.flag);
  return (key === 'ArrowRight') === rtl ? -1 : 1;
}

/**
 * Index of the tablist's single tab stop: the selected tab, or the first tab when `active` matches no
 * key (an unknown or stale `activeKey`). Without the fallback every tab would get tabIndex -1 and the
 * tablist could not be reached with Tab at all. -1 only when there are no tabs.
 */
export function tabStopIndex(keys: string[], active: string | undefined): number {
  if (keys.length === 0) return -1;
  const i = active === undefined ? -1 : keys.indexOf(active);
  return i < 0 ? 0 : i;
}

/**
 * A ScrollView grows by default, which made a scrollable strip as tall as a column parent. A caller's own `flex` or
 * `flexGrow` wins: on device Yoga ranks an explicit `flexGrow` over `flex`, which would leave the strip with no size.
 */
export function stripGrow(own: {flex?: number; flexGrow?: number} | undefined): {flexGrow: 0} | null {
  return own?.flex === undefined && own?.flexGrow === undefined ? {flexGrow: 0} : null;
}
