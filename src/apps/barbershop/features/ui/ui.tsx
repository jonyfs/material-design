import React from 'react';
import {View, Text, Pressable, Platform, StyleSheet, I18nManager, Animated, Easing, useReducedMotion, type TextStyle} from '../../../../rn';
import {useTheme} from '../../../../theme/ThemeContext';
import {easing} from '../../../../theme/easing.js';
import {MaterialShape} from '../../../../components/expressive/MaterialShape';
import {Crest as LibraryCrest} from '../../../../components/core/Crest';
import {crestInk} from '../../../../components/core/crestInk.js';
import {Hero as LibraryHero} from '../../../../components/core/Hero';
import {LinearWavyProgress} from '../../../../components/expressive/LinearWavyProgress';
import {StatusPill} from '../../../../components/core/StatusPill';
import {EmptyState} from '../../../../components/collections/EmptyState';
import {Skeleton, SkeletonGroup} from '../../../../components/collections/Skeleton';
import {Button} from '../../../../components/buttons/Button';
import {Icon} from '../../../../components/core/Icon';
import {Deco, SectionTitle} from '../../../_shared';
import {StateLayer} from '../../../../components/StateLayer';
import type {PressState} from '../../../../components/pressState';
import type {Membership} from '../engine/generate';
import {identityOf} from '../../tenants/identity';
import {useIdentity} from '../../tenants/theme';
import {tenants} from '../engine/engine';

/**
 * Hidden-from-assistive-tech layer that fills its parent. `Deco` itself is an auto-height wrapper, so absolutely
 * positioned art inside it would measure against a zero-height box; this one is the box.
 */
export function DecoFill({children}: {children: React.ReactNode}) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{children}</View>;
}

/** Black or white on a hex fill; also used by the role gate. */
export const onHex = crestInk;

/** Initials from a name or a code. */
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** The crest of a tenant: the library `Crest` with the identity looked up by slug. */
export function Crest({slug, size = 56, shapeIndex = 0}: {slug: string; size?: number; shapeIndex?: number}) {
  const id = identityOf(slug);
  const code = tenants.bySlug(slug)?.code.toUpperCase() ?? initials(id.name);
  return <LibraryCrest code={code} seed={id.seed} shapes={id.shapes} shapeIndex={shapeIndex} size={size} />;
}

/** Round-ish portrait of a barber: the member's shape from the dataset, in container colours, with initials. Decorative. */
export function BarberAvatar({member, name, size = 48, tone = 'secondary'}: {member: Membership; name: string; size?: number; tone?: 'primary' | 'secondary' | 'tertiary'}) {
  const {colors} = useTheme();
  const fill = tone === 'primary' ? colors.primaryContainer : tone === 'tertiary' ? colors.tertiaryContainer : colors.secondaryContainer;
  const ink = tone === 'primary' ? colors.onPrimaryContainer : tone === 'tertiary' ? colors.onTertiaryContainer : colors.onSecondaryContainer;
  return (
    <Deco>
      <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
        <MaterialShape name={member.shapeId} size={size} color={fill} />
        <Text style={{position: 'absolute', color: ink, fontWeight: '700', fontSize: Math.round(size * 0.3)}}>{initials(name)}</Text>
      </View>
    </Deco>
  );
}

/** Numerals in the tenant's number style: monospace for the technical tenant, the plain face elsewhere. */
export function Num({children, style, numberOfLines}: {children: React.ReactNode; style?: TextStyle | TextStyle[]; numberOfLines?: number}) {
  const id = useIdentity();
  const mono: TextStyle = id.hero === 'shelf' ? {fontFamily: Platform.OS === 'web' ? 'ui-monospace, Menlo, Consolas, monospace' : 'monospace'} : {};
  return <Text numberOfLines={numberOfLines} style={[style, mono, {fontVariant: ['tabular-nums']}]}>{children}</Text>;
}

/** Engine status to a pill with words and an icon, so status never relies on colour alone. */
const VISIT_STATUS: Record<string, {tone: 'neutral' | 'success' | 'warning' | 'error' | 'info'; label: string; icon: string}> = {
  proposed: {tone: 'warning', label: 'Waiting for your OK', icon: 'hourglass_top'},
  confirmed: {tone: 'info', label: 'Confirmed', icon: 'event_available'},
  in_service: {tone: 'info', label: 'In the chair', icon: 'content_cut'},
  done: {tone: 'success', label: 'Done', icon: 'check_circle'},
  no_show: {tone: 'error', label: 'Missed', icon: 'event_busy'},
  cancelled: {tone: 'neutral', label: 'Cancelled', icon: 'cancel'},
};
const visitStatus = (status: string) => VISIT_STATUS[status] ?? VISIT_STATUS.confirmed!;

/** The words `VisitStatus` shows, for the name of a row that contains it. */
export const visitStatusLabel = (status: string) => visitStatus(status).label;

export function VisitStatus({status}: {status: string}) {
  const s = visitStatus(status);
  return <StatusPill tone={s.tone} label={s.label} icon={s.icon} />;
}

/** A labelled block of a screen with the tenant heading style. */
export function Block({title, action, children, gap = 12}: {title: string; action?: React.ReactNode; children: React.ReactNode; gap?: number}) {
  return <View style={{gap}}><SectionTitle action={action}>{title}</SectionTitle>{children}</View>;
}

/** A tonal surface (no border): the way this app groups content. */
export function Tonal({children, level = 'surfaceContainerLow', pad = 16, style}: {children: React.ReactNode; level?: 'surfaceContainerLow' | 'surfaceContainer' | 'surfaceContainerHigh'; pad?: number; style?: object}) {
  const {colors, shape} = useTheme();
  return <View style={[{backgroundColor: colors[level], borderRadius: shape.large, padding: pad}, style]}>{children}</View>;
}

/** The library `Hero` with the art of the tenant above. */
export function Hero({children, minHeight = 220}: {children: React.ReactNode; minHeight?: number}) {
  const id = useIdentity();
  return <LibraryHero kind={id.hero} shapes={id.shapes} minHeight={minHeight}>{children}</LibraryHero>;
}

/** Loading placeholder shaped like a screen. */
export function ScreenSkeleton({label = 'Loading'}: {label?: string}) {
  return (
    <SkeletonGroup label={label} style={{padding: 16, gap: 16}}>
      <Skeleton variant="rect" height={200} style={{borderRadius: 28}} />
      <Skeleton variant="text" lines={2} />
      <Skeleton variant="rect" height={96} />
      <Skeleton variant="rect" height={96} />
    </SkeletonGroup>
  );
}

/** Full-screen error with the next step. */
export function ErrorView({message, onRetry}: {message: string; onRetry: () => void}) {
  return <EmptyState variant="error" headline="Could not load this shop" body={`${message}`} action={{label: 'Try again', onPress: onRetry}} />;
}


/**
 * A pressable surface with the library state layer and keyboard focus ring (a bare Pressable has neither).
 * `role` is `button` for actions and `radio` for a choice in a group (then pass `checked`).
 */
export function Tap({onPress, label, role = 'button', checked, radius, ink, style, children}: {onPress: () => void; label?: string; role?: 'button' | 'radio'; checked?: boolean; radius?: number; ink?: string; style?: object; children: React.ReactNode}) {
  const {colors, shape} = useTheme();
  const r = radius ?? shape.large;
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={checked === undefined ? undefined : {checked}} {...(checked === undefined ? {} : {'aria-checked': checked})} onPress={onPress} style={[{borderRadius: r}, style]}>
      {({pressed, hovered, focused}: PressState) => (<>
        <StateLayer color={ink ?? colors.onSurface} radius={r} pressed={pressed} hovered={hovered} focused={focused} />
        {children}
      </>)}
    </Pressable>
  );
}

/**
 * A space between two texts of a pressable with its own label, so the drawn words read apart and the name holds them
 * (WCAG 2.5.3), as `LeaderRow` does. Absolute, so it takes no room and no gap.
 */
export function WordGap() {
  return <Text style={{position: 'absolute'}}>{' '}</Text>;
}

/** A pressable row of icon + label that is at least 48dp high. */
export function ActionRow({icon, label, supporting, onPress}: {icon: string; label: string; supporting?: string; onPress: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <Tap label={supporting ? `${label}, ${supporting}` : label} onPress={onPress} style={{minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, backgroundColor: colors.surfaceContainerLow}}>
      <Deco><Icon name={icon} /></Deco>
      <View style={{flex: 1, paddingVertical: 8}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{label}</Text>
        <WordGap />
        {supporting ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{supporting}</Text> : null}
      </View>
      <Deco><Icon name={I18nManager.isRTL ? 'chevron_left' : 'chevron_right'} /></Deco>
    </Tap>
  );
}

export {Button};

/* Both ways alike, or the breathing is lopsided. */
const BREATHE = easing('standard', Easing);

/**
 * Live Chair: while a visit is in progress its shape breathes between two forms and a wavy bar shows elapsed against planned.
 * With reduced motion the shape is still and the bar is a static value; the words say the same thing.
 */
export function LiveChair({elapsedMin, plannedMin}: {elapsedMin: number; plannedMin: number}) {
  const {colors, typescale} = useTheme();
  const id = useIdentity();
  const reduced = useReducedMotion();
  const t = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (reduced) { t.setValue(0); return undefined; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, {toValue: 1, duration: 1400, easing: BREATHE, useNativeDriver: false}),
      Animated.timing(t, {toValue: 0, duration: 1400, easing: BREATHE, useNativeDriver: false}),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduced, t]);
  const [a, b] = [id.shapes[0], id.shapes[1] ?? id.shapes[0]];
  const size = 72;
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
      <Deco>
        <View style={{width: size, height: size}}>
          <Animated.View style={{position: 'absolute', opacity: t.interpolate({inputRange: [0, 1], outputRange: [1, 0]}), transform: [{scale: t.interpolate({inputRange: [0, 1], outputRange: [1, 0.86]})}]}}><MaterialShape name={a} size={size} color={colors.primary} /></Animated.View>
          <Animated.View style={{position: 'absolute', opacity: t, transform: [{scale: t.interpolate({inputRange: [0, 1], outputRange: [0.86, 1]})}]}}><MaterialShape name={b} size={size} color={colors.primary} /></Animated.View>
        </View>
      </Deco>
      <View style={{flex: 1, gap: 6}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>In the chair now</Text>
        <LinearWavyProgress value={Math.min(1, elapsedMin / plannedMin)} accessibilityLabel={`${elapsedMin} of ${plannedMin} minutes`} />
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${elapsedMin} of ${plannedMin} min`}</Text>
      </View>
    </View>
  );
}
