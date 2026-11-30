import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Avatar, type AvatarProps} from '../../components/core/Avatar';
import {Card} from '../../components/core/Card';
import {CircularProgress} from '../../components/collections/CircularProgress';
import {Svg, Circle} from '../../svg';
import {Snackbar} from '../../components/collections/Snackbar';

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

/** Undo snackbar pinned above the bottom edge of its screen (use bottom 88 above a FAB). */
export function Toast({text, onUndo, onDismiss, bottom = 16}: {text: string | null; onUndo?: () => void; onDismiss: () => void; bottom?: number}) {
  return (
    <View pointerEvents="box-none" style={{position: 'absolute', left: 0, right: 0, bottom}}>
      <Snackbar inline open={!!text} style={{marginHorizontal: 16}} action={onUndo ? {label: 'Undo', onPress: onUndo} : undefined} onDismiss={onDismiss}>{text ?? ''}</Snackbar>
    </View>
  );
}

/** Determinate progress ring (value 0 to 1) with an accessible name and numeric value. */
export function ProgressRing({value, label, size = 72}: {value: number; label: string; size?: number}) {
  const {colors} = useTheme();
  const v = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${label}: ${Math.round(v * 100)}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <CircularProgress indeterminate={false} value={v} size={size} strokeWidth={6}
        renderArc={({size: sz, strokeWidth: sw, color, track}) => {
          const r = (sz - sw) / 2, c = 2 * Math.PI * r;
          return (
            <Svg width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`}>
              <Circle cx={sz / 2} cy={sz / 2} r={r} stroke={track} strokeWidth={sw} fill="none" />
              <Circle cx={sz / 2} cy={sz / 2} r={r} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} transform={`rotate(-90 ${sz / 2} ${sz / 2})`} />
            </Svg>
          );
        }} />
      <View style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center'}} pointerEvents="none">
        <Txt t="labelLarge">{`${Math.round(v * 100)}%`}</Txt>
      </View>
    </View>
  );
}
