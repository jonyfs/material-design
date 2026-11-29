import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../../components/core/Icon';

/** Hides decorative content (avatars, icons next to text) from assistive technology. */
export function Deco({children, style}: {children: React.ReactNode; style?: object}) {
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={style}>{children}</View>;
}

/** Label and value on one line. */
export function KV({k, v}: {k: string; v: string}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, gap: 12}}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{k}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurface, flexShrink: 1, textAlign: 'right'}]}>{v}</Text>
    </View>
  );
}

export function Muted({children}: {children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{children}</Text>;
}

/** A read-only statistic: icon and text, not a button. */
export function Stat({icon, text}: {icon: string; text: string}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.outlineVariant}}>
      <Deco><Icon name={icon} size={18} color={colors.onSurfaceVariant} /></Deco>
      <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{text}</Text>
    </View>
  );
}
