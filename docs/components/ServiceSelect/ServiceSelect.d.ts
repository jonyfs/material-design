export interface Service { id: string; name: string; minutes: number; price?: number; priceFrom?: boolean; description?: string; }
export interface ServiceSelectProps {
  services: Service[];
  selected?: string[];
  onChange?: (ids: string[]) => void;
  multiple?: boolean;
  /** ISO 4217. Default BRL. */
  currency?: string;
  locale?: string;
  showTotal?: boolean;
  style?: object;
}
/** Service picker with a running duration and price total. */
export declare function ServiceSelect(props: ServiceSelectProps): import('react').JSX.Element;
export declare function formatDuration(minutes: number): string;
