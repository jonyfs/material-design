import React from 'react';
import {View, Text, Pressable, Platform, StyleSheet, I18nManager, Animated, useReducedMotion, type TextStyle} from '../../../../rn';
import {Svg, Path, Line, Rect, Defs, LinearGradient, Stop, G} from '../../../../svg';
import {useTheme} from '../../../../theme/ThemeContext';
import {MaterialShape} from '../../../../components/expressive/MaterialShape';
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
import {identityOf, type HeroKind} from '../../tenants/identity';
import {useIdentity} from '../../tenants/theme';
import {tenants} from '../engine/engine';

/**
 * Hidden-from-assistive-tech layer that fills its parent. `Deco` itself is an auto-height wrapper, so absolutely
 * positioned art inside it would measure against a zero-height box; this one is the box.
 */
export function DecoFill({children}: {children: React.ReactNode}) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{children}</View>;
}

/** Black or white, whichever reads better on a hex fill. Used on crests, which sit on a raw seed colour. */
export function onHex(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.3 ? '#1B1B1F' : '#FFFFFF';
}

/** Initials from a name or a code. */
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** A shape with a monogram inside: the crest of a tenant on the raw seed colour, so it reads before the tenant is applied. */
export function Crest({slug, size = 56, shapeIndex = 0}: {slug: string; size?: number; shapeIndex?: number}) {
  const id = identityOf(slug);
  const code = tenants.bySlug(slug)?.code.toUpperCase() ?? initials(id.name);
  return (
    <Deco>
      <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
        <MaterialShape name={id.shapes[shapeIndex % id.shapes.length]} size={size} color={id.seed} />
        <Text style={{position: 'absolute', color: onHex(id.seed), fontWeight: '700', fontSize: Math.round(size * 0.3)}}>{code}</Text>
      </View>
    </Deco>
  );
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

/** Generated artwork of a hero. Only shapes, gradients and lines: no photo, no external file. */
function HeroArt({kind, w, h}: {kind: HeroKind; w: number; h: number}) {
  /* Per instance: `url(#id)` takes the first element with that id on the page. */
  const fade = 'fade' + React.useId().replace(/[^\w-]/g, '');
  const {colors} = useTheme();
  const id = useIdentity();
  const [a, b, c, d, e] = id.shapes;
  const shape = (name: string | undefined, size: number, color: string, style: object, opacity = 1) => (
    <View style={[{position: 'absolute', opacity}, style]}><MaterialShape name={name} size={size} color={color} /></View>
  );
  const line = colors.outline;
  if (kind === 'masthead') {
    return (
      <>
        <Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="xMaxYMid slice">
          <G transform="rotate(18 300 110)">
            {Array.from({length: 14}, (_, i) => <Rect key={i} x={170 + i * 26} y={-80} width={13} height={400} fill={[colors.primary, colors.tertiary, colors.secondary][i % 3]} opacity={0.2} />)}
          </G>
        </Svg>
        {shape(c, 72, colors.primary, {end: 14, bottom: 14}, 0.22)}
      </>
    );
  }
  if (kind === 'numerals') {
    return (
      <>
        <Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="none">
          <Defs><LinearGradient id={fade} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={colors.primaryContainer} /><Stop offset="1" stopColor={colors.tertiaryContainer} /></LinearGradient></Defs>
          <Rect width="400" height="220" fill={`url(#${fade})`} />
        </Svg>
        {shape(b, 120, colors.tertiary, {end: -24, top: -20}, 0.22)}
        {shape(a, 76, colors.primary, {end: 70, bottom: -18}, 0.2)}
        {shape(d, 54, colors.secondary, {end: 24, bottom: 40}, 0.24)}
      </>
    );
  }
  if (kind === 'monogram') {
    return (
      <Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="none">
        <Line x1="20" y1="14" x2="380" y2="14" stroke={colors.primary} strokeWidth="1" />
        <Line x1="20" y1="18" x2="380" y2="18" stroke={colors.primary} strokeWidth="0.5" opacity={0.6} />
        <Line x1="20" y1="202" x2="380" y2="202" stroke={colors.primary} strokeWidth="0.5" opacity={0.6} />
        <Line x1="20" y1="206" x2="380" y2="206" stroke={colors.primary} strokeWidth="1" />
      </Svg>
    );
  }
  if (kind === 'greeting') {
    return (
      <>
        {shape(a, 110, colors.tertiary, {end: -26, top: -22}, 0.26)}
        {shape(b, 84, colors.primary, {end: 56, bottom: -26}, 0.2)}
        {shape(c, 64, colors.secondary, {end: 14, bottom: 34}, 0.3)}
        {shape(e, 48, colors.tertiary, {end: 118, top: 10}, 0.22)}
      </>
    );
  }
  if (kind === 'shelf') {
    return (
      <>
        <Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="xMaxYMid slice">
          {Array.from({length: 9}, (_, i) => <Line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="220" stroke={line} strokeWidth="0.5" opacity={0.16} />)}
          {Array.from({length: 5}, (_, i) => <Line key={`h${i}`} x1="0" y1={i * 55} x2="400" y2={i * 55} stroke={line} strokeWidth="0.5" opacity={0.16} />)}
          <Path d="M300 40 C330 40 350 62 350 96 C350 138 330 170 300 176 C270 170 250 138 250 96 C250 62 270 40 300 40 Z M268 118 L332 118 M286 96 L286 100 M314 96 L314 100" fill="none" stroke={colors.primary} strokeWidth="1.4" opacity={0.3} />
        </Svg>
        {shape(a, 40, colors.primary, {end: 20, bottom: 18}, 0.3)}
        {shape(b, 34, colors.tertiary, {end: 78, top: 18}, 0.3)}
      </>
    );
  }
  return (
    <>
      {shape(a, 150, colors.primary, {end: -34, top: -30}, 0.18)}
      {shape(b, 120, colors.tertiary, {end: 40, bottom: -36}, 0.22)}
      {shape(c, 90, colors.secondary, {end: 96, top: 20}, 0.22)}
      {shape(d, 70, colors.primary, {end: 4, bottom: 40}, 0.2)}
      {shape(e, 56, colors.tertiary, {end: 150, bottom: 8}, 0.2)}
    </>
  );
}

/** The bold hero area of a tenant: a tonal container, generated art behind, content on top. The art differs per tenant. */
export function Hero({children, minHeight = 220}: {children: React.ReactNode; minHeight?: number}) {
  const {colors, shape} = useTheme();
  const id = useIdentity();
  const [box, setBox] = React.useState({w: 0, h: 0});
  return (
    <View onLayout={(e) => setBox({w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height)})} style={{backgroundColor: colors.primaryContainer, borderRadius: shape.extraLarge, overflow: 'hidden', minHeight}}>
      <DecoFill>{box.w > 0 ? <HeroArt kind={id.hero} w={box.w} h={box.h} /> : null}</DecoFill>
      <View style={{padding: 20, gap: 12, flex: 1, justifyContent: 'flex-end'}}>{children}</View>
    </View>
  );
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

/** A pressable row of icon + label that is at least 48dp high. */
export function ActionRow({icon, label, supporting, onPress}: {icon: string; label: string; supporting?: string; onPress: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <Tap label={supporting ? `${label}, ${supporting}` : label} onPress={onPress} style={{minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, backgroundColor: colors.surfaceContainerLow}}>
      <Deco><Icon name={icon} /></Deco>
      <View style={{flex: 1, paddingVertical: 8}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{label}</Text>
        {supporting ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{supporting}</Text> : null}
      </View>
      <Deco><Icon name={I18nManager.isRTL ? 'chevron_left' : 'chevron_right'} /></Deco>
    </Tap>
  );
}

export {Button};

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
      Animated.timing(t, {toValue: 1, duration: 1400, useNativeDriver: false}),
      Animated.timing(t, {toValue: 0, duration: 1400, useNativeDriver: false}),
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
