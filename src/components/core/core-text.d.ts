export function initialsFor(name?: string): string;
export function badgeText(count: number | string, max?: number): string;
export function badgeAnnouncement(count: number | string, label?: string): string;
export function avatarName(name?: string, status?: string, options?: {statusLabel?: string | undefined; fallback?: string | undefined}): string;
export function moreLabel(n: number): string;
export function peopleLabel(n: number): string;
export type AvatarColor = 'primary' | 'secondary' | 'tertiary' | 'error' | 'primaryContainer' | 'secondaryContainer' | 'tertiaryContainer' | 'errorContainer' | 'surfaceContainerHighest';
export const AVATAR_COLORS: AvatarColor[];
export type AvatarOnColor =
  | 'onPrimary' | 'onSecondary' | 'onTertiary' | 'onError' | 'onPrimaryContainer'
  | 'onSecondaryContainer' | 'onTertiaryContainer' | 'onErrorContainer' | 'onSurfaceVariant';
export function avatarRoles(color?: string): [AvatarColor, AvatarOnColor] | undefined;
export function contentScale(points: number[][], halfW: number, halfH: number): number;
export function avatarFit(points: number[][], letters: string, em: number): number;
