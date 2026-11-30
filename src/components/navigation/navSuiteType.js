/**
 * Which navigation component fits the window, free of React so it can be unit tested.
 * Breakpoints are the Material window size classes (width: compact < 600, medium < 840, expanded >= 840;
 * height: compact < 480, medium < 900). Default rule matches Compose's NavigationSuiteScaffold: a bar when
 * the width or the height is compact, a rail for everything else; a drawer is an opt-in at expanded width.
 */
export function widthClass(width) {
  if (!(width >= 600)) return 'compact';
  return width >= 840 ? 'expanded' : 'medium';
}

export function heightClass(height) {
  if (!(height >= 480)) return 'compact';
  return height >= 900 ? 'expanded' : 'medium';
}

export function navigationSuiteType(width, height, {drawerWhenExpanded = false} = {}) {
  const w = widthClass(width);
  if (w === 'compact' || heightClass(height) === 'compact') return 'bar';
  if (drawerWhenExpanded && w === 'expanded') return 'drawer';
  return 'rail';
}
