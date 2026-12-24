export interface AutocompleteOption { label: string; value: string; supporting?: string; }
export interface AutocompleteProps {
  label?: string;
  value?: string;
  options?: AutocompleteOption[];
  onChangeText?: (text: string) => void;
  onSelect?: (option: AutocompleteOption) => void;
  freeSolo?: boolean;
  minChars?: number;
  maxResults?: number;
  filter?: (query: string, options: AutocompleteOption[]) => AutocompleteOption[];
  emptyText?: string;
  /** Spoken count of suggestions. Default "1 suggestion", "2 suggestions"; pass a translation. */
  countText?: (count: number) => string;
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  variant?: 'filled' | 'outlined';
  style?: object;
}
/** A text field that suggests as you type — the WAI-ARIA combobox pattern. */
export declare function Autocomplete(props: AutocompleteProps): import('react').JSX.Element;
/** Accent- and case-insensitive; prefix matches rank above substring matches. */
export declare function defaultFilter(query: string, options: AutocompleteOption[]): AutocompleteOption[];
