export type SizeClass = 'compact' | 'medium' | 'expanded';
export type NavigationSuiteType = 'bar' | 'rail' | 'drawer';
export function widthClass(width: number | undefined): SizeClass;
export function heightClass(height: number | undefined): SizeClass;
export function navigationSuiteType(
  width: number | undefined,
  height: number | undefined,
  options?: {drawerWhenExpanded?: boolean},
): NavigationSuiteType;
