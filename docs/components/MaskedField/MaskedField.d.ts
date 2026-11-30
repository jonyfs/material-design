export interface MaskedFieldProps {
  /** Which document or code format to mask and validate against. */
  format?: 'cpf' | 'cnpj' | 'cep' | 'phoneBR' | 'cnh' | 'pis' | 'tituloEleitor' | 'placa'
    | 'processoCNJ' | 'boleto' | 'iban' | 'card' | 'imei' | 'isbn' | 'gtin' | 'zipUS' | 'ssnUS' | 'postcodeUK';
  value?: string;
  /** Defaults to the format's own label ('CPF', 'IBAN', …). */
  label?: string;
  variant?: 'filled' | 'outlined';
  supporting?: string;
  /** Puts a correctly-formed value in the supporting line. On by default. */
  showExample?: boolean;
  disabled?: boolean;
  required?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Receives the RAW value (digits or alphanumerics) first, the masked string second. */
  onChangeText?: (raw: string, formatted: string) => void;
  /** Fires when validity flips, so a form can gate submission without repeating the check. */
  onValidChange?: (valid: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * Text field that masks as you type and verifies the format's real check digits.
 * Complains on blur or at full length, then re-checks every keystroke so the error clears immediately.
 */
export declare function MaskedField(props: MaskedFieldProps): import('react').JSX.Element;

export interface CodeFormatSpec {
  mask: string;
  keyboard: string;
  label: string;
  hint: string;
  example?: string;
  /** Absent or true when the format carries a verifiable check digit; false when only shape is checked. */
  checkDigit?: boolean;
  validate: (value: string) => boolean;
}

/** The format table, for driving a picker or reusing a validator away from the component. */
export declare function useCodeFormats(): Record<string, CodeFormatSpec>;
