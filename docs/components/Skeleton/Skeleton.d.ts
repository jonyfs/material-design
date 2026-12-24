export interface SkeletonProps {
  variant?: 'text' | 'circle' | 'rect';
  /** For `text`: line count. The last line is drawn at 60% width. */
  lines?: number;
  width?: number | string;
  height?: number;
  /** For `rect` without a height. */
  aspectRatio?: number;
  style?: object;
}
export interface SkeletonGroupProps {
  label?: string;
  children?: React.ReactNode;
  style?: object;
}
/** Placeholder geometry shaped like the content on its way. The pulse only fades, so it keeps running under reduced motion. */
export declare function Skeleton(props: SkeletonProps): import('react').JSX.Element;
/** The single busy region a screen reader hears; children share one pulse. */
export declare function SkeletonGroup(props: SkeletonGroupProps): import('react').JSX.Element;
