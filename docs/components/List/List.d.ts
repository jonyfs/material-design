export interface ListProps { children?: React.ReactNode; style?: object; }
export interface ListItemProps {
  headline: string;
  supporting?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  style?: object;
}

/** Vertical list container. Row height follows line count; supporting text clamps via numberOfLines. */
export declare function List(props: ListProps): import('react').JSX.Element;
/** One list row: leading slot, headline + supporting, trailing slot. Pressable only with onPress. */
export declare function ListItem(props: ListItemProps): import('react').JSX.Element;
