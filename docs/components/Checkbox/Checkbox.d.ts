export interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  error?: boolean;
  onChange?: (checked: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

/** Checkbox — 18dp box in a 40dp touch target. Check mark is an Icon glyph. */
export declare function Checkbox(props: CheckboxProps): import('react').JSX.Element;
