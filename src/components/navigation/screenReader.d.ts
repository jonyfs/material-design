export function announce(os: string, text: string, info: {announceForAccessibility: (text: string) => void}): boolean;
export function moveFocus(
  os: string,
  node: unknown,
  deps: {findNodeHandle: (node: any) => number | null | undefined; setAccessibilityFocus: (tag: number) => void},
): void;
