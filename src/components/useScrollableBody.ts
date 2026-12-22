import React from 'react';
import type {ScrollViewProps} from '../rn';
import {webProps} from '../webStyle';
import {contentOverflows} from './scrollRule';

/**
 * Props for a ScrollView whose content may overflow. A region that scrolls must be reachable by keyboard
 * (axe scrollable-region-focusable) and a focusable region needs a name, so both are added only while
 * the content really overflows; a body that fits stays out of the tab order. `horizontal` measures width.
 * The role is `group`, not `region`: react-native-web draws a region as `<section>`, so the switch replaced the element,
 * which reset whatever was typed inside and left the size observer on the old one, so the tab stop never went away.
 */
export function useScrollableBody(label: string, horizontal = false): ScrollViewProps {
  const [box, setBox] = React.useState({view: 0, content: 0});
  const scrolls = contentOverflows(box.view, box.content);
  return {
    onLayout: (e: {nativeEvent: {layout: {width: number; height: number}}}) => {
      const {width, height} = e.nativeEvent.layout;
      const view = horizontal ? width : height;
      setBox((b) => (b.view === view ? b : {...b, view}));
    },
    onContentSizeChange: (w: number, h: number) => {
      const content = horizontal ? w : h;
      setBox((b) => (b.content === content ? b : {...b, content}));
    },
    ...(scrolls ? {tabIndex: 0, ...webProps({role: 'group'}), accessibilityLabel: label} : null),
  } as ScrollViewProps;
}
