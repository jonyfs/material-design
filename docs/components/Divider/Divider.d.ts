export interface DividerProps {
  /** 'full' spans the container; 'inset' indents both sides 16dp; 'middle-inset' indents the start. */
  variant?: 'full' | 'inset' | 'middle-inset';
  vertical?: boolean;
  style?: object;
}

/** Hairline rule between content. */
export declare function Divider(props: DividerProps): import('react').JSX.Element;
