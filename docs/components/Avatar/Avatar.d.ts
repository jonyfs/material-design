export interface AvatarProps {
  /** Used for the initials, the derived colour and the accessible name. */
  name?: string;
  src?: string;
  /** Material Symbol shown with no image and no name. */
  icon?: string;
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** `circle`, `rounded`, or a `MaterialShape` name. A photo takes a named shape on the web only; on a device it is a circle. */
  shape?: 'circle' | 'rounded' | (string & {});
  /** A theme colour role for the face, with its on-colour for the initials or icon. Omitted, it is derived from `name`. */
  color?: 'primary' | 'secondary' | 'tertiary' | 'error' | 'primaryContainer' | 'secondaryContainer' | 'tertiaryContainer' | 'errorContainer' | 'surfaceContainerHighest';
  status?: 'online' | 'away' | 'busy' | 'offline';
  style?: object;
}
export interface AvatarGroupProps {
  people: {name?: string; src?: string}[];
  max?: number;
  size?: AvatarProps['size'];
  style?: object;
}
/** Image, initials or icon — with colour derived from the name so a person is the same colour everywhere. */
export declare function Avatar(props: AvatarProps): import('react').JSX.Element;
/** Overlapping stack with an "and N more" overflow. */
export declare function AvatarGroup(props: AvatarGroupProps): import('react').JSX.Element;
