import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Avatar, type AvatarProps} from '../../components/core/Avatar';
import {Card} from '../../components/core/Card';

type ColorRole = 'onSurface' | 'onSurfaceVariant' | 'primary' | 'error' | 'onPrimaryContainer' | 'onSecondaryContainer' | 'tertiary';

/** Themed text: `t` is a typescale role, `c` a color role (so dark mode and high contrast always apply). */
export function Txt({t = 'bodyMedium', c = 'onSurface', children, style, numberOfLines, role}: {
  t?: string; c?: ColorRole; children: React.ReactNode; style?: object; numberOfLines?: number; role?: 'header';
}) {
  const {colors, typescale} = useTheme();
  return (
    <Text accessibilityRole={role} numberOfLines={numberOfLines} style={[(typescale as Record<string, object>)[t], {color: (colors as Record<string, string>)[c]}, style]}>
      {children}
    </Text>
  );
}

/** Decorative avatar: hidden from the accessibility tree, so the visible text is the accessible name. */
export function Face({name, size = 'm'}: {name: string; size?: AvatarProps['size']}) {
  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Avatar name={name} size={size} />
    </View>
  );
}

/** A labelled number tile. Plain text, not pressable. */
export function Stat({label, value, hint}: {label: string; value: string; hint?: string}) {
  return (
    <Card variant="filled" style={{padding: 16, gap: 2}}>
      <Txt t="labelMedium" c="onSurfaceVariant">{label}</Txt>
      <Txt t="headlineSmall" role="header">{value}</Txt>
      {hint ? <Txt t="bodySmall" c="onSurfaceVariant">{hint}</Txt> : null}
    </Card>
  );
}

export function Row({children, gap = 8, style}: {children: React.ReactNode; gap?: number; style?: object}) {
  return <View style={[{flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap}, style]}>{children}</View>;
}

/** Wraps an overlay (Dialog, SideSheet, CommandPalette) so it covers the whole screen, not just the scrolled content. */
export function Overlay({children, scroll}: {children: React.ReactNode; scroll: React.ReactNode}) {
  return (
    <View style={{flex: 1, minHeight: 0}}>
      {scroll}
      {children}
    </View>
  );
}
