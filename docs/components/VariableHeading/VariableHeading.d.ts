export interface VariableHeadingProps {
  children?: React.ReactNode;
  /** 'press' animates on touch; 'scroll' maps weight to scroll position; 'none' uses `axes`. */
  trigger?: 'press' | 'scroll' | 'none';
  /** Drive the axes yourself. On native only `wght` is honoured. */
  axes?: {wght: number; wdth?: number; slnt?: number};
  /** On web a `fontFamily` written here wins over Roboto Flex; the brand face on a `typescale` entry does not. A flattened or JSON copy of an entry counts as written. */
  style?: object;
}

/**
 * Display heading whose weight responds to interaction. On native this SNAPS between
 * static weights — RN cannot reach a variable font axis; `wdth` and `slnt` are dropped rather than
 * faked.
 */
export declare function VariableHeading(props: VariableHeadingProps): import('react').JSX.Element;
