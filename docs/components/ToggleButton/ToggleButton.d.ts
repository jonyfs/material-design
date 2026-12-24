export interface ToggleButtonProps {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  selected?: boolean;
  variant?: 'filled' | 'elevated' | 'tonal' | 'outlined';
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** The corner while unselected, 'round' by default; selected takes the other one. */
  shape?: 'round' | 'square';
  disabled?: boolean;
  onChange?: (selected: boolean) => void;
  /** Names the button to a ButtonGroup with a `selectionMode`, which then owns `selected`. */
  value?: string;
  accessibilityLabel?: string;
  style?: object;
}

export declare function ToggleButton(props: ToggleButtonProps): import('react').JSX.Element;

export declare const ElevatedToggleButton: React.FC<ToggleButtonProps>;

export declare const TonalToggleButton: React.FC<ToggleButtonProps>;

export declare const OutlinedToggleButton: React.FC<ToggleButtonProps>;
