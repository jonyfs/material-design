import React from 'react';
import {Text, View} from '../rn';
import {useTheme} from './ThemeContext';
import {resolveColors} from './resolve';
import {generateVariant, VARIANTS, VARIANT_LABELS} from './variants';
import type {Mode, Variant} from './variants';

export type VariantsGridProps = {
  /** Seed colour, `#rrggbb`. Every card is generated from it. */
  seed: string;
  /** Contrast level applied to every card. */
  contrast: 'standard' | 'medium' | 'high';
};

type Roles = Record<string, string>;

const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
/** WCAG 2.x contrast ratio of two `#rrggbb` colours. */
export function wcagRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** [swatch role, role its text sits on, label] */
const SWATCHES: ReadonlyArray<readonly [string, string, string]> = [
  ['primary', 'onPrimary', 'Primary'],
  ['primaryContainer', 'onPrimaryContainer', 'Primary container'],
  ['secondaryContainer', 'onSecondaryContainer', 'Secondary container'],
  ['tertiaryContainer', 'onTertiaryContainer', 'Tertiary container'],
  ['successContainer', 'onSuccessContainer', 'Success container'],
  ['warningContainer', 'onWarningContainer', 'Warning container'],
  ['infoContainer', 'onInfoContainer', 'Info container'],
  ['errorContainer', 'onErrorContainer', 'Error container'],
];

function Card({variant, mode, seed, contrast}: {variant: Variant; mode: Mode; seed: string; contrast: VariantsGridProps['contrast']}) {
  const base = generateVariant(seed, 'tonalSpot', mode, 0) as Roles;
  const c = resolveColors({base, mode, level: contrast, variant, seed}) as Roles;
  return (
    <View
      accessible
      accessibilityLabel={`${VARIANT_LABELS[variant]}, ${mode}`}
      style={{width: 260, padding: 12, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.outlineVariant}}>
      <Text style={{color: c.onSurface, fontWeight: '600', marginBottom: 8}}>
        {VARIANT_LABELS[variant]} / {mode}
      </Text>
      {SWATCHES.map(([fill, on, label]) => (
        <View key={fill} style={{backgroundColor: c[fill], borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, marginBottom: 4, flexDirection: 'row', justifyContent: 'space-between'}}>
          <Text style={{color: c[on], fontSize: 12}}>{label}</Text>
          <Text style={{color: c[on], fontSize: 12}}>{wcagRatio(c[on], c[fill]).toFixed(1)}:1</Text>
        </View>
      ))}
      <Text style={{color: c.onSurfaceVariant, fontSize: 11, marginTop: 4}}>
        text on surface {wcagRatio(c.onSurface, c.surface).toFixed(1)}:1
      </Text>
    </View>
  );
}

/** Nine variants, light and dark, generated from one seed, each swatch labelled with the WCAG ratio of its text. */
export function VariantsGrid({seed, contrast}: VariantsGridProps) {
  const t = useTheme() as {colors: Roles};
  return (
    <View>
      <Text style={{color: t.colors.onSurface, marginBottom: 12}}>
        Seed {seed}, contrast {contrast}. Tonal Spot is the default scheme this library ships.
      </Text>
      {(['light', 'dark'] as const).map((mode) => (
        <View key={mode} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12}}>
          {VARIANTS.map((v) => (
            <Card key={`${v}-${mode}`} variant={v} mode={mode} seed={seed} contrast={contrast} />
          ))}
        </View>
      ))}
    </View>
  );
}
