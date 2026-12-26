export interface Service { id: string; name: string; minutes: number; price?: number; priceFrom?: boolean; description?: string;
  /** The row cannot be toggled. With `multiple`, a chosen one stays chosen; a single choice moves to the row picked instead. */
  disabled?: boolean;
  /** Why, shown under the row and spoken with it. */
  disabledReason?: string;
}
/** Overrides for the built-in copy. Functions, because word order and plurals differ between languages. */
export interface ServiceSelectLabels {
  from?: (price: string) => string;
  count?: (n: number) => string;
  maxReached?: (max: number) => string;
}
export interface ServiceSelectProps {
  services: Service[];
  selected?: string[];
  onChange?: (ids: string[]) => void;
  multiple?: boolean;
  /** ISO 4217. Default BRL. */
  currency?: string;
  locale?: string;
  showTotal?: boolean;
  /** Default: Intl with the currency's own decimals, dropped only when every price is whole. */
  formatPrice?: (amount: number) => string;
  formatDuration?: (minutes: number) => string;
  labels?: ServiceSelectLabels;
  /** With `multiple`, rows that are not chosen are disabled once this many are. Every id in `selected` counts, also one
   *  that `services` does not list (filtered out), so drop ids that no longer exist. The total covers listed services only. */
  max?: number;
  style?: object;
}
/** Service picker with a running duration and price total. */
export declare function ServiceSelect(props: ServiceSelectProps): import('react').JSX.Element;
export declare function formatDuration(minutes: number): string;
