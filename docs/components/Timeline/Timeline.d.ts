export interface TimelineEvent { key: string; title: string; time?: string; body?: string; icon?: string; status?: 'done' | 'current' | 'upcoming' | 'error'; }
export interface TimelineProps { events: TimelineEvent[]; style?: object; }
/** A vertical list of events in order — order progress, history, audit log. */
export declare function Timeline(props: TimelineProps): import('react').JSX.Element;
