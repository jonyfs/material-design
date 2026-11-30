export function copyText(value: string, env?: {navigator?: unknown; document?: unknown}): Promise<boolean>;
export function copyAnnouncement(state: 'idle' | 'copied' | 'failed', labels?: {copied?: string; failed?: string}): string;
export function copyButtonName(copyLabel?: string, label?: string): string;
