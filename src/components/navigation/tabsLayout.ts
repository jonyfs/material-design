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
 * this object to the indicator and adds nothing positional, so the unit tests on its result are the guard.
 */
export function indicatorStyle(o: {x: number; width: number; barWidth: number; variant: 'primary' | 'secondary'; rtl: boolean; color: string}) {
  return {
    position: 'absolute' as const, bottom: 0, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3,
    backgroundColor: o.color,
    ...indicatorPosition(o),
  };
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
