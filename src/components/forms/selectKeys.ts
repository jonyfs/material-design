/**
 * React keys and the selected row for Select's options.
 *
 * - `optionKeys`: the value itself when it is unique, so a row keeps its identity (and its focus) when options
 *   are inserted or reordered. A repeated value gets a `#n` suffix, skipping any suffix a real value already
 *   uses, so two options with one value no longer collide.
 * - `selectedIndex`: selection is by value, and a single-select listbox has at most one selected option, so the
 *   first option with the value is the selected one. The field's label and the roving focus use the same row.
 */
export function optionKeys(values: string[]): string[] {
  const taken = new Set(values);
  const used = new Set<string>();
  return values.map((v) => {
    let key = v;
    /* A repeat: the first `v#n` that no row has used and no real value owns. */
    for (let n = 1; used.has(key); n++) {
      key = `${v}#${n}`;
      if (taken.has(key)) key = v;
    }
    used.add(key);
    return key;
  });
}

export function selectedIndex(values: string[], value: string | undefined): number {
  return value === undefined ? -1 : values.indexOf(value);
}

/**
 * The values more than one option uses, each once, in order. Selection is by value (`onChange` reports a value), so
 * picking the second option of a repeated value selects the first one; Select warns in development when this is
 * not empty (#267). Give every option its own value.
 */
export function duplicateValues(values: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) (seen.has(v) ? dup : seen).add(v);
  return [...dup];
}
