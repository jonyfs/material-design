export interface SignaturePadProps {
  /** Receives all strokes as one SVG path string ('' when cleared). */
  onChange?: (svgPath: string) => void;
  height?: number;
  strokeWidth?: number;
  label?: string;
  /** Show a "Type instead" path — the accessible alternative. */
  allowTyped?: boolean;
  onTypeInstead?: () => void;
  style?: object;
}
/** Handwritten signature over the SVG seam; no extra native dependency. */
export declare function SignaturePad(props: SignaturePadProps): import('react').JSX.Element;
