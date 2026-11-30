export interface ChipProps {
  variant?: 'assist' | 'filter' | 'input' | 'suggestion';
  label: string;
  icon?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onClose?: () => void;
  style?: object;
}

/** Chip — assist, filter, input or suggestion. Filter shows a leading check when selected. */
export declare function Chip(props: ChipProps): import('react').JSX.Element;
/** A wrapping row of chips. */
export declare function ChipSet(props: {children?: React.ReactNode; style?: object}): import('react').JSX.Element;
