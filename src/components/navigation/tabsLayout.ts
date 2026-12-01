/**
 * A DOM id for a tab or its panel. A raw key may hold a space or punctuation, which makes an invalid
 * id token (`aria-controls` and `aria-labelledby` split on whitespace). Every character outside
 * `[A-Za-z0-9-]` becomes `_<hex>_`, so the result is valid and two different keys never collide
 * (`a b` and `a_b` stay distinct because `_` itself is encoded).
 */
export function tabDomId(idPrefix: string, part: 'tab' | 'panel', key: string): string {
  const safe = key.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.codePointAt(0)!.toString(16)}_`);
  return `${idPrefix}-${part}-${safe}`;
}

/** The attributes of the panel a tab controls (web). Pure, so the id contract is unit-tested. */
export function tabPanelAttrs(idPrefix: string, key: string) {
  return {
    role: 'tabpanel',
    id: tabDomId(idPrefix, 'panel', key),
    'aria-labelledby': tabDomId(idPrefix, 'tab', key),
  };
}
