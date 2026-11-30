export interface SwipeAction { key: string; label: string; icon: string; destructive?: boolean; onPress?: () => void; }
export interface SwipeableRowProps { children: React.ReactNode; actions: SwipeAction[]; /** A visible button that opens the same actions — for mouse and switch users. */ showMore?: boolean; style?: object; }
/** Swipe to reveal actions — also exposed as accessibility actions, never swipe-only. */
export declare function SwipeableRow(props: SwipeableRowProps): import('react').JSX.Element;
