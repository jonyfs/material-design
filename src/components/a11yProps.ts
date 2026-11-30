import React from 'react';

/**
 * A spoken hint for a pressable or a static view. React Native reads `accessibilityHint`.
 * react-native-web drops both `accessibilityHint` and `aria-description` before they reach the DOM,
 * so on the web the attribute is written on the node itself (`applyHint`, through `useHintRef`).
 * Returns the native prop only when there is a hint, so nothing is rendered as `undefined`.
 */
export function hintProps(hint?: string): {accessibilityHint?: string} {
  return hint ? {accessibilityHint: hint} : {};
}

/** The accessible name of a list row: the caller's, else the headline plus the supporting text. */
export function rowName(headline: string, supporting?: string, custom?: string): string {
  if (custom) return custom;
  return supporting ? `${headline}, ${supporting}` : headline;
}

/** Sets or clears `aria-description` on a DOM node. Inert for anything that is not a DOM element. */
export function applyHint(node: unknown, hint?: string): void {
  const el = node as {setAttribute?: (k: string, v: string) => void; removeAttribute?: (k: string) => void} | null;
  if (!el || typeof el.setAttribute !== 'function' || typeof el.removeAttribute !== 'function') return;
  if (hint) el.setAttribute('aria-description', hint);
  else el.removeAttribute('aria-description');
}

/** Ref callback that keeps `aria-description` on the web node equal to `hint`. On device it does nothing. */
export function useHintRef(hint?: string) {
  return React.useCallback((node: unknown) => applyHint(node, hint), [hint]);
}
