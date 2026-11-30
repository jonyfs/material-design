import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';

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
