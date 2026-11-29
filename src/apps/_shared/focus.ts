import {Platform} from '../../rn';

/* Focus helpers for the shell. Web only: on native the screen reader focus is not moved (see docs/apps.md,
   "Web-first, native-ready status"). Every function is a no-op off the web. */

interface FocusableNode {
  focus(o?: {preventScroll?: boolean}): void;
  hasAttribute(n: string): boolean;
  setAttribute(n: string, v: string): void;
  isConnected?: boolean;
}
const isNode = (n: unknown): n is FocusableNode => !!n && typeof (n as FocusableNode).focus === 'function';

/** The focused DOM element, to restore later. */
export function activeNode(): unknown {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  return document.activeElement;
}

/** Focus a node, making a non-interactive one programmatically focusable (tabindex -1). Returns true on success. */
export function focusNode(n: unknown): boolean {
  if (Platform.OS !== 'web' || !isNode(n) || n.isConnected === false) return false;
  if (!n.hasAttribute('tabindex')) n.setAttribute('tabindex', '-1');
  n.focus({preventScroll: true});
  return true;
}
