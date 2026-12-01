import React from 'react';

/**
 * Tint an icon node with its host's content colour.
 *
 * React Native has no colour inheritance, so a nav item that renders `{item.icon}` directly gets
 * whatever the Icon resolved on its own — `onSurfaceVariant` — regardless of what it is sitting on.
 * That is right for an inactive destination and wrong for an active one, whose pill is
 * `secondaryContainer` and whose content must therefore be `onSecondaryContainer`.
 *
 * An optional `size` fills in the same way: an untinted web glyph is 14px, and a navigation item wants 24dp.
 * An explicit `color` on the node always wins: a caller who tinted an icon deliberately meant it.
 *
 * Lowercase on purpose — this is shared machinery, not a design-system component, and the compiler
 * only exposes capitalised exports on the public namespace.
 */
export function tintIcon(node, color, size) {
  if (!React.isValidElement(node)) return node;
  const patch = {};
  if (node.props.color === undefined) patch.color = color;
  if (size !== undefined && node.props.size === undefined) patch.size = size;
  return Object.keys(patch).length ? React.cloneElement(node, patch) : node;
}
