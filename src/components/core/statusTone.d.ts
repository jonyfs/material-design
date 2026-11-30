export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';
export const STATUS_TONES: readonly StatusTone[];
export function statusRoles(tone: string | undefined): {container: string; content: string};
export function statusName(label: string, override?: string): string;
