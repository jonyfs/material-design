export const FLEXIBLE_HEIGHTS: Record<'medium' | 'large', {expanded: number; collapsed: number}>;
export function collapseFraction(offset: number | undefined, range: number): number;
export function barHeight(variant: 'medium' | 'large', fraction: number): number;
export function expandedTitleOpacity(fraction: number): number;
export function exposedTitle(fraction: number): 'expanded' | 'collapsed';
export function collapsedTitleOpacity(fraction: number): number;
