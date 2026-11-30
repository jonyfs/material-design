export interface SwitchProps {
  value?: boolean;
  disabled?: boolean;
  /** Show a check glyph in the thumb when on. */
  icons?: boolean;
  onValueChange?: (value: boolean) => void;
  accessibilityLabel?: string;
  /** Mirror the thumb (on is the left end). Defaults to `I18nManager.isRTL`. */
  rtl?: boolean;
  style?: object;
}

/** M3 switch — thumb grows 16→24dp between off and on (28dp while pressed), driven by a spring. */
export declare function Switch(props: SwitchProps): import('react').JSX.Element;
