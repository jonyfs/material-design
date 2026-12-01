import React from 'react';
import {Text, View} from '../rn';
import {useTheme} from './ThemeContext';
import {resolveColors, loadVariantEngine} from './resolve';
import {normalizeSeed} from './seed';
import {VARIANTS, VARIANT_LABELS} from './variant-names';
import type {Mode, Variant} from './variant-names';

type Engine = Awaited<ReturnType<typeof loadVariantEngine>>;

/** Used when the seed control holds something that is not a colour, so a half-typed value cannot crash the story. */
const FALLBACK_SEED = '#6750a4';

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
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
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

function Card({variant, mode, seed, contrast, engine}: {variant: Variant; mode: Mode; seed: string; contrast: VariantsGridProps['contrast']; engine: Engine}) {
  const base = engine.generateVariant(seed, 'tonalSpot', mode, 0) as Roles;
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
          <Text style={{color: c[on], fontSize: 12}}>{wcagRatio(c[on] ?? '', c[fill] ?? '').toFixed(1)}:1</Text>
        </View>
      ))}
      <Text style={{color: c.onSurfaceVariant, fontSize: 11, marginTop: 4}}>
        text on surface {wcagRatio(c.onSurface ?? '', c.surface ?? '').toFixed(1)}:1
      </Text>
    </View>
  );
}

/** Nine variants, light and dark, generated from one seed, each swatch labelled with the WCAG ratio of its text. */
export function VariantsGrid({seed: rawSeed, contrast}: VariantsGridProps) {
  const t = useTheme() as {colors: Roles};
  const [engine, setEngine] = React.useState<Engine | null>(null);
  React.useEffect(() => {
    let alive = true;
    loadVariantEngine().then((e) => alive && setEngine(e));
    return () => {
      alive = false;
    };
  }, []);
  const valid = normalizeSeed(rawSeed);
  const seed = valid ?? FALLBACK_SEED;
  if (!engine) return <Text style={{color: t.colors.onSurface}}>Loading the variant engine...</Text>;
  return (
    <View>
      {valid ? null : (
        <Text style={{color: t.colors.error, marginBottom: 8}}>
          {JSON.stringify(rawSeed)} is not a hex colour; showing {FALLBACK_SEED}.
        </Text>
      )}
      <Text style={{color: t.colors.onSurface, marginBottom: 12}}>
        Seed {seed}, contrast {contrast}. Tonal Spot is the default scheme this library ships.
      </Text>
      {(['light', 'dark'] as const).map((mode) => (
        <View key={mode} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12}}>
          {VARIANTS.map((v) => (
            <Card key={`${v}-${mode}`} variant={v} mode={mode} seed={seed} contrast={contrast} engine={engine} />
          ))}
        </View>
      ))}
    </View>
  );
}
