export const DEFAULT_LIST_DETAIL_BREAKPOINT: 840;
export type ListDetailMode = 'both' | 'detail' | 'list';
export function listDetailMode(width: number | undefined, selected: boolean, breakpoint?: number): ListDetailMode;
export function focusTarget(prevSelected: boolean, selected: boolean): 'detail' | 'list' | null;
