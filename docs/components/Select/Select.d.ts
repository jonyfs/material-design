export interface SelectOption { label: string; value: string; }

export interface SelectProps {
  label?: string;
  value?: string;
  options?: SelectOption[];
  supporting?: string;
  /** Error state — field, label and supporting text take the error role. */
  error?: boolean;
  /** Shown in place of `supporting` while `error` is set, and folded into the announced name. */
  errorText?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  /** Shown when nothing is selected. Defaults to `Select`; pass your own translation. */
  placeholder?: string;
  style?: object;
}

/** Menu-backed select. Menu renders inline (RN has no portal in the base library). */
export declare function Select(props: SelectProps): import('react').JSX.Element;
