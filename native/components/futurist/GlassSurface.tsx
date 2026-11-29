import React from 'react';
import {View, StyleSheet} from '../../rn.jsx';
import {BlurView, hasNativeBlur} from '../../blur.jsx';
import {useTheme} from '../../theme/ThemeProvider.jsx';

/**
 * Translucent container with a refraction edge — the "smart glass" surface.
 *
 * Two things carry over from the web version and one is new to React Native.
 *
 * Carried over: an OPAQUE scrim sits under the translucent tint, so text contrast has a knowable
 * worst case regardless of what is behind the panel. Material's own surfaces are opaque precisely
 * because contrast over an arbitrary backdrop is untestable; the scrim buys the effect back without
 * giving up the guarantee.
 *
 * New: `backdrop-filter` has no RN equivalent, so the blur comes from a native view through the blur
 * seam (`expo-blur` or `@react-native-community/blur`). Without that dependency the panel is flat
 * translucency — and because the blur is what separates foreground text from background detail, the
 * component RAISES its tint opacity when no native blur is present. The difference is between "less
 * pretty" and "cannot read the label".
 *
 * `layer` (1–3) offsets and shadows the panel so stacked panels read as separate planes.
 */
export interface GlassSurfaceProps {
  children?: React.ReactNode;
  /** Full spectral refraction edge instead of the subtle hairline. */
  prism?: boolean;
  /** Deep shadow plus a small glow, so the panel reads as hovering. */
  float?: boolean;
  /** 1–3. Offsets and shadows the panel so a stack reads as separate planes. */
  layer?: 1 | 2 | 3;
  /** Blur strength passed to the native view. Ignored by the fallback. */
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

  /* No blur means the tint has to do the separating on its own. */
  const tintOpacity = hasNativeBlur ? 0.55 : 0.86;

  return (
    <View
      style={[
        styles.root,
        {backgroundColor: colors.scrim},
        layer ? {marginTop: -32, marginStart: LAYER_OFFSET[layer] || 0} : null,
        float ? elevation.level3 : null,
        style,
      ]}>
      <BlurView
        intensity={intensity}
        tint="dark"
        style={[
          StyleSheet.absoluteFill,
          {backgroundColor: colors.surfaceContainerHigh, opacity: tintOpacity},
        ]}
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
