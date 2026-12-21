type OverlayMotionTokens = {duration: {short2: number; short3: number; short4: number; medium2: number}};
export function overlayDurations(motion: OverlayMotionTokens, kind?: 'surface' | 'hint'): {enter: number; exit: number};
export function overlayTravel(px: number, reduced: boolean): number;
