import React from 'react';
import {View} from '../rn';
import {useTheme} from '../theme/ThemeContext';

/**
 * Story decorator: renders the story plus hidden 1px swatches of the theme roles a disabled control or a
 * state layer uses, so a play test compares a rendered colour with the active theme's role instead of a literal
 * (the toolbar can switch themes). Read one with `toneOf(canvasElement, 'onSurface')`.
 */
const ROLES = ['onSurface', 'surface', 'surfaceContainerHighest', 'onSecondaryContainer', 'onError', 'onErrorContainer'] as const;
type Role = (typeof ROLES)[number];

function Probes() {
  const {colors} = useTheme();
  return (
    <View style={{position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0}} aria-hidden>
      {ROLES.map((r) => <View key={r} testID={'tone-' + r} style={{width: 1, height: 1, backgroundColor: (colors as Record<string, string>)[r]}} />)}
    </View>
  );
}

export const withToneProbes = (Story: React.ComponentType) => (<><Story /><Probes /></>);

export function toneOf(canvas: HTMLElement, role: Role): string {
  const n = canvas.querySelector<HTMLElement>(`[data-testid="tone-${role}"]`);
  if (!n) throw new Error('withToneProbes decorator missing');
  return getComputedStyle(n).backgroundColor;
}
