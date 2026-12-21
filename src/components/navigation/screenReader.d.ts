export function announce(os: string, text: string, info: {announceForAccessibility: (text: string) => void}): boolean;
export function createAnnouncer(onMount?: boolean): (os: string, text: string, info: {announceForAccessibility: (text: string) => void}) => void;
export function textOf(node: import('react').ReactNode, textTypes?: readonly unknown[]): string;
export function moveFocus(
  os: string,
  node: unknown,
  deps: {findNodeHandle: (node: any) => number | null | undefined; setAccessibilityFocus: (tag: number) => void},
): void;
