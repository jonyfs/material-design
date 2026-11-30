export interface Swatch { value: string; name: string; }
export interface ColorSwatchPickerProps { swatches: Swatch[]; value?: string; onChange?: (value: string) => void; label?: string; size?: number; style?: object; }
/** Choose from a curated set of named colours; the check contrasts with each swatch. */
export declare function ColorSwatchPicker(props: ColorSwatchPickerProps): import('react').JSX.Element;
