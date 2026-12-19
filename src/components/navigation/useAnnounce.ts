import React from 'react';
import {AccessibilityInfo, Platform} from '../../rn';
import {announce} from './screenReader.js';

/** Speaks `text` on iOS each time it changes (not on mount), where `accessibilityLiveRegion` does nothing. Web and
 *  Android keep hearing the component's own live region. */
export function useAnnounce(text: string): void {
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; return; }
    announce(Platform.OS, text, AccessibilityInfo);
  }, [text]);
}
