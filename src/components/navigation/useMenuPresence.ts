import React from 'react';
import {Platform, useModalFocus} from '../../rn';
import {useDismissOnBack} from '../useDismissOnBack';
import {useOverlayMotion} from '../useOverlayMotion';

/**
 * What `Menu` and `GroupedMenu` share about being open: motion, focus and dismissal.
 *
 * A menu is not a dialog: Tab leaves it (no trap), Escape, Android's back and VoiceOver's
 * escape gesture close it, focus goes back to the trigger. All of that needs `onDismiss`. A menu without it is a fixed part of the page, so it must not register for back either: a
 * surface that cannot be dismissed would keep the press from the Dialog around it (see `dismissStack`).
 *
 * `content` is what the menu shows, kept from the last open render: callers change it in the render that closes the
 * menu (a cleared selection, a flipped label), and the exit would otherwise fade out a different menu.
 *
 * Spread `surfaceProps` on the surface, and render nothing while `mounted` is false. From the commit that closes it,
 * a leaving menu is hidden from assistive tech and takes no pointer. While `open` is false its items must also leave the
 * Tab order and ignore a press, but not through `disabled`: react-native-web gives a disabled Pressable `box-none`, which
 * turns pointer events back on for its children.
 */
export function useMenuPresence<T>(open: boolean, onDismiss: (() => void) | undefined, content: T) {
  const surface = React.useRef<any>(null);
  const last = React.useRef(content);
  if (open) last.current = content;
  const {mounted, rise} = useOverlayMotion(open, 'hint');
  const dismissible = open && !!onDismiss;
  useModalFocus(dismissible, {ref: surface, onDismiss, trap: false, mounted});
  useDismissOnBack(dismissible, onDismiss);
  /* Without `onDismiss` nothing hands focus back, and the item that had it would keep it, hidden, until it unmounts. */
  React.useLayoutEffect(() => {
    if (open || Platform.OS !== 'web') return;
    const focused = document.activeElement as HTMLElement | null;
    if (focused && surface.current?.contains?.(focused)) focused.blur();
  }, [open]);
  return {
    mounted,
    content: last.current,
    motion: rise(8),
    surfaceProps: {
      ref: surface,
      pointerEvents: open ? undefined : ('none' as const),
      'aria-hidden': open ? undefined : true,
      onAccessibilityEscape: dismissible ? onDismiss : undefined,
    },
  };
}
