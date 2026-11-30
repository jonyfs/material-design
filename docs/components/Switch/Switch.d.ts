export interface SwitchProps {
  value?: boolean;
  disabled?: boolean;
  /** Show a check glyph in the thumb when on. */
  icons?: boolean;
  onValueChange?: (value: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

/** M3 switch — thumb grows 16→24dp between off and on, driven by a spring. */
export declare function Switch(props: SwitchProps): import('react').JSX.Element;
