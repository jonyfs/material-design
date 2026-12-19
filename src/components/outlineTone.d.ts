export interface OutlineStyles {
  width: number;
  root: {borderWidth: number; borderColor: string};
  layer: null | {
    position: 'absolute'; top: number; start: number; end: number; bottom: number;
    borderWidth: number; borderColor: string; borderRadius: number; opacity: number;
  };
}
export function outlineStyles(args: {
  disabled: boolean; border: string; radius: number; onSurface: string; disabledContainer: number; width?: number;
}): OutlineStyles;
