export interface WeekStripDay { date: string; availability?: 'open' | 'few' | 'full' | 'closed'; }
export interface WeekStripProps { days: WeekStripDay[]; selected?: string; onSelect?: (date: string) => void; locale?: string; style?: object; }
/** A horizontal strip of the next N days with an availability dot under each. */
export declare function WeekStrip(props: WeekStripProps): import('react').JSX.Element;
