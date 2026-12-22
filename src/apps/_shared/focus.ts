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

/** Focus a node, making a non-interactive one programmatically focusable (tabindex -1). Returns false when it is gone or hidden. */
export function focusNode(n: unknown): boolean {
  if (Platform.OS !== 'web' || !isNode(n) || n.isConnected === false) return false;
  if (!n.hasAttribute('tabindex')) n.setAttribute('tabindex', '-1');
  n.focus({preventScroll: true});
  return document.activeElement === (n as unknown);
}

/** Nothing has focus, or a screen on its way out still has it. */
export function focusIsLost(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return false;
  const a = document.activeElement;
  return !a || a === document.body || !!a.closest('[inert]');
}

/** Focus the first heading inside `container`. Returns false when there is none. */
export function focusHeading(container: unknown): boolean {
  if (Platform.OS !== 'web' || !container) return false;
  return focusNode((container as Element).querySelector('h1,h2,h3,[role="heading"]'));
}
