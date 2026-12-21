/** `spatial`: translate, scale, size, shape. `effects`: opacity and colour. */
export type MotionKind = 'spatial' | 'effects';
export function snaps(kind: MotionKind, reduced: boolean): boolean;
