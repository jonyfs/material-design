export interface SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  /** The Button sizes, applied to both halves. Defaults to 's', the 40dp baseline. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  open?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
  /** Accessible name of the trailing half. Defaults to 'More actions'. */
  moreLabel?: string;
  style?: object;
}

export declare function SplitButton(props: SplitButtonProps): import('react').JSX.Element;
