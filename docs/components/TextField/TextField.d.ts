export interface TextFieldProps {
  variant?: 'filled' | 'outlined';
  label?: string;
  value?: string;
  placeholder?: string;
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  /** Runs alongside the internal focus handling that drives the floating label, not instead of it. */
  onFocus?: (e: unknown) => void;
  onBlur?: (e: unknown) => void;
  keyboardType?: string;
  secureTextEntry?: boolean;
  multiline?: boolean;
  /** Overrides `label` as the announced name. Only needed when the visible label is not the name. */
  accessibilityLabel?: string;
  /** Extra props for the underlying TextInput — keyboard handlers, ARIA state, autofill hints. Cannot
   *  override `value`, the accessible name or the focus handlers, which the field owns. */
  inputProps?: object;
  style?: object;
}

/** Filled or outlined text field with a floating label. Label floats on focus or value (M3 rule). */
export declare function TextField(props: TextFieldProps): import('react').JSX.Element;
