export interface RangeSliderProps { value: [number, number]; onChange?: (v: [number, number]) => void; min?: number; max?: number; step?: number; /** Smallest allowed distance between the thumbs. */ minGap?: number; format?: (n: number) => string; labels?: [string, string]; style?: object; }
/** Two thumbs that never cross; each is its own slider for assistive tech. */
export declare function RangeSlider(props: RangeSliderProps): import('react').JSX.Element;
