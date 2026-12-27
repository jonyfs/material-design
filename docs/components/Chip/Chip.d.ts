export interface ChipProps {
  variant?: 'assist' | 'filter' | 'input' | 'suggestion';
  label: string;
  /** A Material Symbols name, or your own element; an element without `color` or `size` gets the chip's tint and 18dp. */
  icon?: import('react').ReactNode;
  /** M3 elevated style, for assist, filter and suggestion chips. Ignored on input chips. */
  elevated?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onClose?: () => void;
  /** Accessible name of an input chip's remove button: the full text, or a function of the chip label. Defaults to `Remove <label>`. */
  /** Touch-target reach above and below the 32dp chip, in dp. Default 4 (40dp); use 8 with a `ChipSet` `rowGap` of 16 for 48dp. */
  touchSlop?: number;
  removeLabel?: string | ((label: string) => string);
  style?: object;
}

/** Chip — assist, filter, input or suggestion, optionally elevated. Filter shows a leading check when selected. */
export declare function Chip(props: ChipProps): import('react').JSX.Element;
/** A wrapping row of chips. */
export declare function ChipSet(props: {children?: React.ReactNode; style?: object}): import('react').JSX.Element;
