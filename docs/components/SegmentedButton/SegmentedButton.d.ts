export interface Segment { key: string; label?: string; icon?: string; }
export interface SegmentedButtonProps {
  segments?: Segment[];
  selected?: string[];
  /** Multi-select is a checkbox group on purpose (`aria-checked`); single-select is a radio group with roving focus. */
  multiSelect?: boolean;
  disabled?: boolean;
  onChange?: (selected: string[]) => void;
  /** Accessible name of the group. */
  accessibilityLabel?: string;
  style?: object;
}

/** Connected row of 2–5 segments, single or multi select. Per-segment radius computed by index. */
export declare function SegmentedButton(props: SegmentedButtonProps): import('react').JSX.Element;
