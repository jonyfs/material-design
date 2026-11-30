export interface SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  open?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
  style?: object;
}

export declare function SplitButton(props: SplitButtonProps): import('react').JSX.Element;
