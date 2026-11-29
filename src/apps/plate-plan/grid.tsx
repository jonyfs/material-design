import React from 'react';
import {View} from '../../rn';

/**
 * Same idea as the shared `Grid`, but it keeps its last width while the section is hidden. The shared Grid
 * measures 0 while a detail is pushed (the section is `display: none`), unmounts its items, and so loses the
 * element that should get focus back. Remove this copy once the shared Grid ignores a zero width.
 */
export function FlowGrid({children, minItem = 240, gap = 12}: {children: React.ReactNode; minItem?: number; gap?: number}) {
  const [w, setW] = React.useState(0);
  const cols = Math.max(1, Math.floor((w + gap) / (minItem + gap)));
  const items = React.Children.toArray(children);
  return (
    <View onLayout={(e) => { const nw = e.nativeEvent.layout.width; if (nw > 0) setW(nw); }} style={{flexDirection: 'row', flexWrap: 'wrap', gap}}>
      {w > 0 ? items.map((c, i) => <View key={i} style={{width: (w - gap * (cols - 1)) / cols}}>{c}</View>) : null}
    </View>
  );
}
