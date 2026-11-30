export interface ChipInputProps { value?: string[]; onChange?: (tags: string[]) => void; label?: string; placeholder?: string; max?: number; /** Invalid tags stay, drawn in the error colour. */ validate?: (tag: string) => boolean; style?: object; }
/** Free-form tags: Enter or comma commits, paste splits, Backspace selects then removes. */
export declare function ChipInput(props: ChipInputProps): import('react').JSX.Element;
