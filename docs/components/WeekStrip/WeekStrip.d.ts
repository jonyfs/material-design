export interface WeekStripDay { date: string; availability?: 'open' | 'few' | 'full' | 'closed' | 'none' | 'unknown'; caption?: string; selectable?: boolean; }
export interface WeekStripProps { days: WeekStripDay[]; selected?: string; onSelect?: (date: string) => void; locale?: string; labels?: Partial<Record<'few' | 'full' | 'closed' | 'none' | 'unknown', string | undefined>>; layout?: 'scroll' | 'fit'; accessibilityLabel?: string; style?: object; }
/** A horizontal strip of the next N days with an availability mark under each. */
export declare function WeekStrip(props: WeekStripProps): import('react').JSX.Element;
