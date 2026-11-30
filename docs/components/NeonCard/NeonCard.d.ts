export interface NeonCardProps {
  children?: React.ReactNode;
  accent?: 'primary' | 'secondary' | 'tertiary';
  /** Mirror the diagonal — long corners on the other pair. */
  alt?: boolean;
  /** Render as a pressable, with a press that swaps the diagonal. */
  interactive?: boolean;
  onPress?: () => void;
  style?: object;
}

/**
 * Card with asymmetric corners and accent glow. Android has no coloured shadow, so it falls
 * back to an accent border there.
 */
export declare function NeonCard(props: NeonCardProps): import('react').JSX.Element;
