export interface ToggleFabProps {
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Shown while closed, for example an add icon. */
  icon: React.ReactNode;
  /** Shown while expanded, usually a close icon. Defaults to `icon`, rotated 45 degrees. */
  expandedIcon?: React.ReactNode;
  /** Accessible name, for example "Create". Required: the glyphs carry no text. */
  label: string;
  size?: 'medium' | 'large';
  /** Set when the button controls a menu, so assistive technology announces the popup. */
  controlsMenu?: boolean;
  /** The pressable element, for example to give focus back to it when the menu closes. */
  ref?: React.Ref<any>;
  style?: object;
}

export declare function ToggleFab(props: ToggleFabProps): import('react').JSX.Element;
