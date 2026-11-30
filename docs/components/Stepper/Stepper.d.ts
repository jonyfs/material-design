export interface Step { label: string; supporting?: string; error?: boolean; }
export interface StepperProps {
  steps: Step[];
  /** Index of the current step; earlier steps are complete. */
  active: number;
  orientation?: 'horizontal' | 'vertical';
  /** Only completed steps and the current one are pressable. */
  onStepPress?: (index: number) => void;
  style?: object;
}
/** Progress through a fixed sequence — checkout, onboarding, a multi-page form. */
export declare function Stepper(props: StepperProps): import('react').JSX.Element;
