export interface SegItem { headline: string; supporting?: string; leading?: React.ReactNode; trailing?: React.ReactNode; }

export interface SegmentedListProps {
  items?: SegItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  style?: object;
}

export declare function SegmentedList(props: SegmentedListProps): import('react').JSX.Element;

export declare function StaticListItem(props: object): import('react').JSX.Element;
