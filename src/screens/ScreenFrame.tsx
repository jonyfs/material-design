import React from 'react';
import {ScrollView, StyleSheet, Text, View} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {Icon} from '../components/core/Icon';
import {NavigationBar} from '../components/navigation/NavigationBar';

/** Phone-sized frame shared by every screen story. Colors come from the active theme only. */
export function ScreenFrame({children, footer}: {children: React.ReactNode; footer?: React.ReactNode}) {
  const {colors, shape} = useTheme();
  return (
    <View style={styles.outer}>
      <View style={[styles.phone, {backgroundColor: colors.surface, borderRadius: shape.extraLarge, borderColor: colors.outlineVariant}]}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>{children}</ScrollView>
        {footer}
      </View>
    </View>
  );
}

/** Section heading. */
export function SectionLabel({children}: {children: string}) {
  const {colors, typescale} = useTheme();
  return (
    <Text accessibilityRole="header" style={[typescale.labelLarge, {color: colors.onSurfaceVariant, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8}]}>
      {children}
    </Text>
  );
}

/** A tonal tile with a caption and a value. */
export function Stat({label, value}: {label: string; value: string}) {
  const {colors, typescale, shape} = useTheme();
  return (
    <View style={[styles.stat, {backgroundColor: colors.surfaceContainer, borderRadius: shape.large}]}>
      <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{label}</Text>
      <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{value}</Text>
    </View>
  );
}

/** Decorative icon tinted from the theme. */
export function Glyph({name, size = 24}: {name: string; size?: number}) {
  const {colors} = useTheme();
  return <Icon name={name} size={size} color={colors.onSurfaceVariant} />;
}

export function ScreenNav({active, items}: {active: string; items: {key: string; label: string; icon: string}[]}) {
  const {colors} = useTheme();
  return (
    <NavigationBar
      activeKey={active}
      destinations={items.map((i) => ({key: i.key, label: i.label, icon: <Icon name={i.icon} size={24} color={colors.onSurfaceVariant} />}))}
    />
  );
}

export const row = StyleSheet.create({
  r: {flexDirection: 'row', alignItems: 'center'},
  pad: {paddingHorizontal: 20},
});

/** Story plumbing: fullscreen layout plus a backdrop that follows the theme/mode/contrast toolbar. */
export function ScreenBackdrop({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <View style={{backgroundColor: colors.surfaceContainerLowest, minHeight: '100vh' as any}}>{children}</View>;
}
export const screenDecorators = [(Story: React.ComponentType) => <ScreenBackdrop><Story /></ScreenBackdrop>];

const styles = StyleSheet.create({
  outer: {alignItems: 'center', paddingVertical: 16},
  phone: {width: 390, height: 844, overflow: 'hidden', borderWidth: 1},
  flex: {flex: 1},
  content: {paddingBottom: 24},
  stat: {flex: 1, padding: 12, gap: 2},
});
