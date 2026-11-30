export interface RatingProps { value?: number; max?: number; onChange?: (v: number) => void; /** Display only: renders halves, not focusable. Default when no onChange. */ readOnly?: boolean; size?: number; /** Review count shown beside a display. */ count?: number; label?: string; style?: object; }
/** A score out of N — interactive radio group, or a read-only display with halves. */
export declare function Rating(props: RatingProps): import('react').JSX.Element;
