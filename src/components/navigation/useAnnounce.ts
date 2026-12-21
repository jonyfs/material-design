import React from 'react';
import {AccessibilityInfo, Platform} from '../../rn';
import {createAnnouncer} from './screenReader.js';

/** Speaks `text` on iOS each time it changes, where `accessibilityLiveRegion` does nothing. Web and Android keep hearing
 *  the component's own live region. The first text is not spoken unless `onMount` is set (read once, at mount). */
export function useAnnounce(text: string, {onMount = false}: {onMount?: boolean} = {}): void {
  const [say] = React.useState(() => createAnnouncer(onMount));
  React.useEffect(() => {
    say(Platform.OS, text, AccessibilityInfo);
  }, [say, text]);
}
