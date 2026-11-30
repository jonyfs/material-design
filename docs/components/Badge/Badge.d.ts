export interface BadgeProps {
  /** Omit for the 6dp dot. */
  count?: number | string;
  /** Cap the displayed number — 100 renders '99+' when max is 99. Does not affect the announcement. */
  max?: number;
  /** What the count means, e.g. 'unread messages'. Announced as "3 unread messages". */
  label?: string;
  style?: object;
}

/** Small count or dot marker, usually pinned to an icon. */
export declare function Badge(props: BadgeProps): import('react').JSX.Element;
