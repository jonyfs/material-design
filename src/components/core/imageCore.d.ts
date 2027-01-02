export function imageSource(src: string | number | {uri: string} | null | undefined): {uri: string} | number | null;
export function imageA11y(label: string | undefined, decorative: boolean | undefined):
  | {'aria-hidden': true; accessibilityElementsHidden: true; importantForAccessibility: 'no-hide-descendants'}
  | {accessible: true; accessibilityRole: 'image'; accessibilityLabel: string};
export function imageUnnamed(label: string | undefined, decorative: boolean | undefined): boolean;
