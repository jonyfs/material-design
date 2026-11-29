import React from 'react';
import {ScrollView, StyleSheet, Text, View} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {Icon} from '../components/core/Icon';
import {fitScale, frameMode, layoutClass, resolveDevice} from './frame-size.js';
import {NavigationBar} from '../components/navigation/NavigationBar';

export type DeviceName = 'auto' | 'compact' | 'large' | 'tabletPortrait' | 'tabletLandscape';
export const deviceOptions: DeviceName[] = ['auto', 'compact', 'large', 'tabletPortrait', 'tabletLandscape'];
export type ScreenProps = {
  /** Frame preset. `auto` is full-bleed below 600dp and a centered compact phone frame above it. */
  device?: DeviceName;
};

/** Forces a fixed-size, unscaled frame, used by the gallery thumbnails (the parent scales it). */
const EmbeddedContext = React.createContext(false);
export function EmbeddedScreens({children}: {children: React.ReactNode}) {
  return <EmbeddedContext.Provider value>{children}</EmbeddedContext.Provider>;
}

export function useViewport() {
  const read = () => (typeof window === 'undefined' ? {w: 390, h: 844} : {w: window.innerWidth, h: window.innerHeight});
  const [size, setSize] = React.useState(read);
  React.useEffect(() => {
    const on = () => setSize(read());
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

const GUTTER = 16;

function useFrameSpec(device: DeviceName) {
  const embedded = React.useContext(EmbeddedContext);
  const vp = useViewport();
  const bleed = !embedded && device === 'auto' && frameMode(vp.w, vp.h) === 'bleed';
  const size = resolveDevice(device);
  const scale = embedded ? 1 : fitScale(vp.w - 2 * GUTTER, vp.h - 2 * GUTTER, size.width, size.height);
  return {embedded, bleed, size, scale, vp};
}

/** Width of the screen area in dp, so screens can reflow for medium and expanded windows. Pass the same `device` as the frame. */
export function useScreenLayout(device: DeviceName = 'auto') {
  const {bleed, size, vp} = useFrameSpec(device);
  const width = bleed ? vp.w : size.width;
  const cls = layoutClass(width) as 'compact' | 'medium' | 'expanded';
  return {width, cls, expanded: cls === 'expanded'};
}

/**
 * Screen container shared by every screen story. Colors come from the active theme only.
 * Below 600dp (or in a short landscape window) it fills the window edge to edge, honoring safe-area
 * insets. Otherwise it shows a centered device frame that scales down, never up, to fit the window.
 */
export function ScreenFrame({children, footer, device = 'auto'}: {children: React.ReactNode; footer?: React.ReactNode} & ScreenProps) {
  const {colors, shape} = useTheme();
  const {embedded, bleed, size, scale, vp} = useFrameSpec(device);
  const body = (
    <>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>{children}</ScrollView>
      {footer}
    </>
  );
  if (bleed) {
    return (
      <>
        <View
          style={[
            styles.bleed,
            {backgroundColor: colors.surface, paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)', paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)'} as any,
          ]}>
          {body}
        </View>
      </>
    );
  }
  return (
    <>
      <View style={embedded ? undefined : styles.stage}>
        <View style={{width: size.width * scale, height: size.height * scale}}>
          <View
            style={[
              styles.phone,
              {width: size.width, height: size.height, backgroundColor: colors.surface, borderRadius: shape.extraLarge, borderColor: colors.outlineVariant},
              {transform: [{scale}], transformOrigin: 'top left'} as any,
            ]}>
            {body}
          </View>
        </View>
      </View>
    </>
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

/** Story plumbing: a viewport-sized layer (so the Storybook padding never causes overflow) that follows the theme/mode/contrast toolbar. */
export function ScreenBackdrop({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <View style={[styles.backdrop, {backgroundColor: colors.surfaceContainerLowest} as any]}>{children}</View>;
}
export const screenDecorators = [(Story: React.ComponentType) => <ScreenBackdrop><Story /></ScreenBackdrop>];

const styles = StyleSheet.create({
  backdrop: {position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden'} as any,
  stage: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: GUTTER},
  bleed: {flex: 1, overflow: 'hidden'},
  phone: {overflow: 'hidden', borderWidth: 1},
  flex: {flex: 1},
  content: {flexGrow: 1, paddingBottom: 24},
  stat: {flex: 1, padding: 12, gap: 2},
});
