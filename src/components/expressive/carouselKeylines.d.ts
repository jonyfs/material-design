export interface Keylines {
  large: number;
  medium: number;
  small: number;
  gap: number;
  step: number;
  shown: number;
  states: {x: number; width: number}[][];
}
export declare function keylines(count: number, width: number): Keylines | null;
export declare function revealState(k: Keylines, current: number, index: number): number;
