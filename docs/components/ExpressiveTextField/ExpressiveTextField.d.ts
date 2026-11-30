export interface ExpressiveTextFieldProps {
  label?: string;
  value?: string;
  placeholder?: string;
  supporting?: string;
  error?: boolean;
  /** Shown in place of `supporting` while `error` is set, and folded into the announced name. */
  errorText?: string;
  disabled?: boolean;
  shape?: 'rounded' | 'boxy';
  tone?: 'tonal' | 'plain';
  labelPosition?: 'above' | 'inside' | 'cutout';
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  /** Overrides `label` as the announced name. Only needed when the visible label is not the name. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function ExpressiveTextField(props: ExpressiveTextFieldProps): import('react').JSX.Element;
