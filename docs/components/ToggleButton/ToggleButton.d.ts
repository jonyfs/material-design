export interface ToggleButtonProps {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  selected?: boolean;
  variant?: 'filled' | 'elevated' | 'tonal' | 'outlined';
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  disabled?: boolean;
  onChange?: (selected: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

export declare function ToggleButton(props: ToggleButtonProps): import('react').JSX.Element;

export declare const ElevatedToggleButton: React.FC<ToggleButtonProps>;

export declare const TonalToggleButton: React.FC<ToggleButtonProps>;

export declare const OutlinedToggleButton: React.FC<ToggleButtonProps>;
