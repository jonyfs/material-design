import React from 'react';
import {View, StyleSheet} from '../../rn';
import {BlurView} from '../../blur';
import {useTheme} from '../../theme/ThemeProvider';
import {glassLayers} from './glass.js';

/**
 * Translucent container with a refraction edge — the "smart glass" surface.
 *
 * Two layers sit under the content and `intensity` (0–100) drives both. The BLUR layer paints no
 * colour at all, only a `backdrop-filter` (web fallback) or a native blur view, so what is behind the
 * panel is genuinely blurred. The TINT layer above it is the surface colour at a variable opacity:
 * more intensity means more blur and a more transparent tint. They used to be one layer, with the
 * tint painted opaque enough to hide the blur, so the control did nothing.
 *
 * Contrast is a floor, not a hope. The tint opacity never drops below the value at which the text
 * colour still reaches 4.5:1 over the worst possible backdrop (pure black or white), see `glass.js`.
 * That replaces the old opaque scrim, which is what made the panel unreadable-proof and blur-proof at once.
 *
 * `layer` (1–3) offsets and shadows the panel so stacked panels read as separate planes.
 */
export interface GlassSurfaceProps {
  children?: React.ReactNode;
  /** Full spectral refraction edge instead of the subtle hairline. */
  prism?: boolean;
  /** Deep shadow (`elevation.level3`, a black shadow in every theme) so the panel reads as hovering. No glow is drawn. */
  float?: boolean;
  /** 1–3. Offsets and shadows the panel so a stack reads as separate planes. */
  layer?: 1 | 2 | 3;
  /** 0–100. More blur and a more transparent tint; tint opacity is floored so text keeps 4.5:1 contrast. */
  intensity?: number;
  style?: object;
}

const styles = StyleSheet.create({
  root: {borderRadius: 28, overflow: 'hidden'},
  body: {paddingVertical: 20, paddingHorizontal: 24},
  /* The refraction edge is a border, not a masked gradient: RN has no `mask-composite`, so the
     web version's 1px gradient hairline cannot be reproduced. A hairline border in the accent colour
     is the honest substitute — same read at a glance, no fake gradient. */
  edge: {borderWidth: 1},
});

const LAYER_OFFSET = {1: 0, 2: 28, 3: 56};

export function GlassSurface({
  children, prism = false, float = false, layer, intensity = 50, style,
}: GlassSurfaceProps) {
  const {colors, elevation} = useTheme();

  const {blur, opacity} = glassLayers(intensity, {fg: colors.onSurface, tint: colors.surfaceContainerHigh});

  return (
    <View
      style={[
        styles.root,
        layer ? {marginTop: -32, marginStart: LAYER_OFFSET[layer] || 0} : null,
        float ? elevation.level3 : null,
        style,
      ]}>
      <BlurView intensity={blur * 2} tint="dark" style={StyleSheet.absoluteFill} />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, {backgroundColor: colors.surfaceContainerHigh, opacity}]}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.edge,
          {borderRadius: 28, borderColor: prism ? colors.primary : colors.outlineVariant},
        ]}
      />
      <View style={styles.body}>{children}</View>
    </View>
  );
}
