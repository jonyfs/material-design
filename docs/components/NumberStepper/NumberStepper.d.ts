export interface NumberStepperProps { value?: number; onChange?: (v: number) => void; min?: number; max?: number; step?: number; label?: string; suffix?: string; disabled?: boolean; style?: object; }
/** A small integer with − and +, and a typeable value clamped on blur. */
export declare function NumberStepper(props: NumberStepperProps): import('react').JSX.Element;
