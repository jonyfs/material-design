export interface ChipProps {
  variant?: 'assist' | 'filter' | 'input' | 'suggestion';
  label: string;
  icon?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onClose?: () => void;
  /** Accessible name of an input chip's remove button: the full text, or a function of the chip label. Defaults to `Remove <label>`. */
  removeLabel?: string | ((label: string) => string);
  style?: object;
}

/** Chip — assist, filter, input or suggestion. Filter shows a leading check when selected. */
export declare function Chip(props: ChipProps): JSX.Element;
/** A wrapping row of chips. */
export declare function ChipSet(props: {children?: React.ReactNode; style?: object}): JSX.Element;
