export interface VerticalDragHandleProps {
  /** Size in dp of the pane before the handle. */
  value: number;
  min?: number;
  max?: number;
  /** Keyboard step in dp. */
  step?: number;
  /** Length of the handle in dp. */
  length?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  /** Fires once when a drag ends. */
  onDragEnd?: (value: number) => void;
  /** Accessible name, for example "Resize list pane". Required. */
  accessibilityLabel: string;
  style?: object;
}

export declare function VerticalDragHandle(props: VerticalDragHandleProps): import('react').JSX.Element;
