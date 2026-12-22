export interface SwitchProps {
  value?: boolean;
  disabled?: boolean;
  /** Show an icon in the thumb on both states: close when off, check when on. The off thumb is then 24dp, not 16. */
  icons?: boolean;
  onValueChange?: (value: boolean) => void;
  accessibilityLabel?: string;
  /** Mirror the thumb (on is the left end). Defaults to `I18nManager.isRTL`. */
  rtl?: boolean;
  style?: object;
}

/** M3 switch — thumb grows 16→24dp between off and on (24dp on both with `icons`, 28dp while pressed), driven by a spring. */
export declare function Switch(props: SwitchProps): import('react').JSX.Element;
