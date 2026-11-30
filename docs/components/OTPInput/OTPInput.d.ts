export interface OTPInputProps {
  length?: number;
  value?: string;
  onChangeText?: (code: string) => void;
  /** Fires once when the last character arrives. */
  onComplete?: (code: string) => void;
  alphanumeric?: boolean;
  secure?: boolean;
  error?: boolean;
  errorText?: string;
  label?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  style?: object;
}
/** A one-time code drawn as cells over ONE input, so paste and SMS autofill work. */
export declare function OTPInput(props: OTPInputProps): import('react').JSX.Element;
