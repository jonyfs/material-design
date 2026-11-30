export interface MaterialShapeProps {
  /** Shape name from MATERIAL_SHAPES — 'circle' | 'cookie4' | 'clover8' | 'burst' | 'heart' | … */
  name?: string;
  size?: number;
  color?: string;
  /** Content clipped to the shape instead of filling it. Web only — see the prompt. */
  children?: React.ReactNode;
  accessibilityLabel?: string;
  style?: object;
}

export interface ShapeMorphProps {
  from?: string;
  to?: string;
  /** 0–1. Pass it to drive the morph yourself; omit it and `trigger` animates it. */
  progress?: number;
  /** 'press' and 'loop' work on device; 'hover' only under react-native-web. */
  trigger?: 'press' | 'loop' | 'hover';
  size?: number;
  color?: string;
  duration?: number;
  style?: object;
}

/** A single shape from the Material 3 Expressive shape library, drawn through the SVG seam. */
export declare function MaterialShape(props: MaterialShapeProps): import('react').JSX.Element;

/** Morph between two named shapes — real geometric interpolation, not a radius trick. */
export declare function ShapeMorph(props: ShapeMorphProps): import('react').JSX.Element;

/** Every shape in the library, keyed by name. */
export declare const MATERIAL_SHAPES: Record<string, {r: (t: number) => number; post?: (pts: number[][]) => number[][]}>;
export declare const SHAPE_NAMES: string[];

/** Sample a named shape to normalised points — same count and order for every shape, so any two lerp. */
export declare function shapePoints(name: string): number[][];
/** Linear interpolation between two point sets — this is the morph. */
export declare function lerpPoints(a: number[][], b: number[][], t: number): number[][];
/** Closed cubic path through the points. */
export declare function pointsToPath(pts: number[][], size?: number): string;
/** Named shape → SVG path string at `size`. */
export declare function shapePath(name: string, size?: number): string;
