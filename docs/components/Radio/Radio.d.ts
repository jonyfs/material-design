export interface RadioProps {
  selected?: boolean;
  disabled?: boolean;
  /** Error state — both rings and the dot take the error role. */
  error?: boolean;
  onSelect?: () => void;
  accessibilityLabel?: string;
  style?: object;
}

/** Radio button — single-choice, so it takes selected/onSelect rather than a toggle. */
export declare function Radio(props: RadioProps): import('react').JSX.Element;
