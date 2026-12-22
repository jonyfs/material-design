import type {AccessibilityActionEvent} from 'react-native';

export function nudgeValue(value: number, steps: number, min: number, max: number, step?: number): number;
export function sliderActions(disabled: boolean, nudge: (direction: 1 | -1) => void): {
  accessible: true;
  accessibilityActions?: {name: 'increment' | 'decrement'}[];
  onAccessibilityAction?: (e: AccessibilityActionEvent) => void;
};
export function valueLabelText(o: {
  value: number; min: number; max: number;
  step?: number | undefined; valueText?: string | undefined; formatValue?: ((value: number) => string) | undefined;
}): string;
export function labelOffset(center: number, labelLength: number, trackLength: number): number;
