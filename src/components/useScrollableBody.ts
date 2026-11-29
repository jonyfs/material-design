import React from 'react';
import type {ScrollViewProps} from '../rn';
import {contentOverflows} from './scrollRule';

/**
 * Props for a ScrollView whose content may overflow. A region that scrolls must be reachable by keyboard
 * (axe scrollable-region-focusable) and a focusable region needs a name, so both are added only while
 * the content really overflows; a body that fits stays out of the tab order.
 */
export function useScrollableBody(label: string): ScrollViewProps {
  const [box, setBox] = React.useState({view: 0, content: 0});
  const scrolls = contentOverflows(box.view, box.content);
  return {
    onLayout: (e: {nativeEvent: {layout: {height: number}}}) => {
      const h = e.nativeEvent.layout.height;
      setBox((b) => (b.view === h ? b : {...b, view: h}));
    },
    onContentSizeChange: (_w: number, h: number) => setBox((b) => (b.content === h ? b : {...b, content: h})),
    ...(scrolls ? {tabIndex: 0, accessibilityRole: 'region' as any, accessibilityLabel: label} : null),
  } as ScrollViewProps;
}
