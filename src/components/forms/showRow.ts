import type React from 'react';
import type {ScrollView, View} from '../../rn';

type Scroller = React.ComponentRef<typeof ScrollView>;
type Row = React.ComponentRef<typeof View>;

/**
 * Scrolls a list (Select, Autocomplete) by as little as shows the whole `row`, and nothing around the list: the browser's
 * `scrollIntoView` and `focus` would move the page as well. A device has no arrow keys here, so it needs this only for a
 * list that has just opened, at the top.
 */
export function showRow(scroller: Scroller | null, row: Row | null) {
  if (!scroller || !row) return;
  const box: unknown = scroller.getScrollableNode?.();
  if (typeof HTMLElement !== 'undefined' && box instanceof HTMLElement) {
    const [r, b] = [(row as unknown as HTMLElement).getBoundingClientRect(), box.getBoundingClientRect()];
    /* Under a CSS `scale` or `zoom` the rects are in screen pixels and `scrollTop` is in the list's own. */
    const ratio = box.offsetHeight && b.height ? b.height / box.offsetHeight : 1;
    const above = (r.top - b.top) / ratio;
    const below = (r.bottom - b.bottom) / ratio;
    if (above < 0) box.scrollTop += above;
    else if (below > 0) box.scrollTop += Math.min(below, above); // a row taller than the list shows from its top
    return;
  }
  const content = scroller.getInnerViewRef?.();
  if (!content) return;
  row.measureLayout(content as Row, (_x, y, _w, height) => {
    (scroller as unknown as Row).measure((_sx, _sy, _sw, room) => {
      if (y + height > room) scroller.scrollTo({y: Math.min(y, y + height - room), animated: false});
    });
  });
}
