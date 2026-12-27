import React from 'react';
import {Text, View} from '../rn';
import {webProps} from '../webStyle';
import {useTheme} from '../theme/ThemeContext';

/** The shared frame of the `Theme/*` foundation pages: an introduction, then titled sections of wrapping cards. */
export function FoundationPage({intro, children}: {intro: string; children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{gap: 32}}>
      <Text style={[typescale.bodyLarge, {color: colors.onSurface, maxWidth: 640}]}>{intro}</Text>
      {children}
    </View>
  );
}

export function FoundationSection({title, note, children}: {title: string; note?: string; children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{gap: 16}}>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" {...webProps({'aria-level': 2})} style={[typescale.titleLarge, {color: colors.onSurface}]}>{title}</Text>
        {note ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, maxWidth: 640}]}>{note}</Text> : null}
      </View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>{children}</View>
    </View>
  );
}

/** A token's name with its values underneath, always in the surface's own text roles. `dense` fits long names under a 128dp tile. */
export function TokenCaption({name, dense = false, children}: {name: string; dense?: boolean; children?: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return (
    <View>
      <Text style={[dense ? {...typescale.labelMedium, letterSpacing: 0} : typescale.labelLarge, {color: colors.onSurface}]}>{name}</Text>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{children}</Text>
    </View>
  );
}
