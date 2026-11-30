export type AppointmentStatus = 'scheduled' | 'confirmed' | 'inService' | 'done' | 'noShow' | 'cancelled';
export interface AppointmentCardProps {
  start: string;
  minutes: number;
  client: {name: string; src?: string};
  services: string[];
  staff?: string;
  status?: AppointmentStatus;
  /** Omit for roles that may not see money. */
  price?: number;
  currency?: string;
  timeZone?: string;
  locale?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
  /** Status names and "to"/"with", for non-English apps. */
  labels?: Partial<Record<AppointmentStatus, string>> & {to?: string; with?: string};
  style?: object;
}
/** One appointment row; status drives the whole visual hierarchy. */
export declare function AppointmentCard(props: AppointmentCardProps): import('react').JSX.Element;
