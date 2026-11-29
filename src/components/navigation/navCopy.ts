/** Pure naming helper for NavigationBar items, free of React so it can be unit tested. */
import {badgeAnnouncement} from '../core/core-text.js';

/**
 * Accessible name of a destination: the visible label first, then what the badge says ("Messages, 3 new").
 * The label stays first so the visible label is always contained in the name (WCAG 2.5.3). `badgeLabel`
 * overrides what is derived from a `Badge` element's `count` and `label`; an explicit '' leaves the badge out.
 */
export function navItemLabel(label: string, badge: unknown, badgeLabel?: string): string {
  if (typeof badgeLabel === 'string') return badgeLabel ? `${label}, ${badgeLabel}` : label;
  if (!badge || typeof badge !== 'object' || !('props' in badge)) return label;
  const p = (badge as {props?: {count?: number | string; label?: string}}).props || {};
  const said = p.count === undefined || p.count === null ? p.label || 'New activity' : badgeAnnouncement(p.count, p.label);
  return `${label}, ${said}`;
}
