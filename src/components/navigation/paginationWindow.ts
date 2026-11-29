/* Pure page-window logic, kept free of React and platform imports so node:test can load it. */

/** 1-based page window with 'gap' markers. Exported for tables that render their own page controls. */
export function pageWindow(page: number, count: number, siblings = 1): (number | 'gap')[] {
  /* Constant length by construction: 2·siblings + 5 slots in every position. The first version kept
     first/last/current/siblings and collapsed whatever was left, which measured 4, 5, 6 or 7 slots
     depending on the page — so the buttons moved under the pointer, the exact thing the comment above
     promised they would not do. Near an edge, the window now EXTENDS into the slot a gap would have used. */
  const span = siblings * 2 + 5;
  if (count <= span) return Array.from({length: count}, (_, i) => i + 1);
  const run = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => a + i);
  if (page <= siblings + 3) return [...run(1, siblings * 2 + 3), 'gap', count];
  if (page >= count - siblings - 2) return [1, 'gap', ...run(count - siblings * 2 - 2, count)];
  return [1, 'gap', ...run(page - siblings, page + siblings), 'gap', count];
}

/** Width in dp of the numbered row: two 48dp arrows plus `slots` 48dp buttons or 24dp gaps. */
export function numberedRowWidth(page: number, count: number, siblings = 1): number {
  const items = pageWindow(page, count, siblings);
  return 96 + items.reduce<number>((w, p) => w + (p === 'gap' ? 24 : 48), 0);
}

/** True when the numbered row fits `available` dp. Unknown width (before first layout) fits. */
export function numberedRowFits(available: number | undefined, page: number, count: number, siblings = 1): boolean {
  return available === undefined || numberedRowWidth(page, count, siblings) <= available;
}
