export interface ChamferPanelProps {
  children?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** 'diagonal' cuts two corners; 'all' cuts four. */
  corners?: 'diagonal' | 'all';
  /** Stroke the bevel in the accent colour. A real stroke, not an overlay. */
  edge?: boolean;
  style?: object;
}

/**
 * Panel with diagonal cut corners, drawn as an SVG polygon. Unlike the web version its
 * `edge` is a real stroke.
 */
export declare function ChamferPanel(props: ChamferPanelProps): import('react').JSX.Element;
