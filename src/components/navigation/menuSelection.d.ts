export type MenuSelectionMode = 'none' | 'single' | 'multiple';
export function nextSelection(mode: MenuSelectionMode, selected: string[], key: string): string[];
export function itemRole(mode: MenuSelectionMode): 'menuitem' | 'menuitemradio' | 'menuitemcheckbox';
export function isChecked(mode: MenuSelectionMode, selected: string[], key: string): boolean | undefined;
export function flattenGroups<G extends {key: string; items: unknown[]}>(
  groups: G[],
): Array<{groupKey: string; item: G['items'][number]; index: number}>;
