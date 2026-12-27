import React from 'react';
import {View, StyleSheet, useWindowDimensions} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {NavigationBar, type NavDestination} from './NavigationBar';
import {NavigationDrawer} from './NavigationDrawer';
import {WideNavigationRail} from '../expressive/WideNavigationRail';
import {navigationSuiteType, type NavigationSuiteType} from './navSuiteType.js';

/**
 * Adaptive navigation scaffold (NavigationSuiteScaffold in Compose): the same destinations shown as a
 * navigation bar, a rail or a drawer depending on the window, with the content filling the rest.
 *
 * The rule matches Compose and is unit tested (`navSuiteType.js`): a bar when the width is compact
 * (under 600dp) or the height is compact (under 480dp, a landscape phone), a rail otherwise, and a
 * permanent drawer only when `drawerWhenExpanded` is set and the width is expanded (840dp and up).
 * Size comes from the window; `width` and `height` override it, for a container narrower than the window.
 *
 * Only ONE navigation component is mounted at a time, so there is a single navigation landmark and a
 * single tab order. Destinations keep their own labels, so a name is the same in all three forms. In
 * DOM order the navigation precedes the content, which is also the focus order.
 */
export interface NavigationSuiteProps {
  destinations: NavDestination[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Use a permanent drawer instead of a rail at expanded width. */
  drawerWhenExpanded?: boolean;
  /** Drawer heading, when shown. */
  drawerHeadline?: string;
  /** Names the navigation landmark in all three forms. Needed where the page has another navigation. */
  accessibilityLabel?: string;
  /** Override the measured width, in dp. */
  width?: number;
  /** Override the measured height, in dp. */
  height?: number;
  /** The destination content. */
  children?: React.ReactNode;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', flex: 1},
  column: {flexDirection: 'column', flex: 1},
  content: {flex: 1, minWidth: 0, minHeight: 0},
});

export function NavigationSuite({
  destinations, activeKey, onChange, drawerWhenExpanded = false, drawerHeadline, width, height, children, style, accessibilityLabel,
}: NavigationSuiteProps) {
  const {colors} = useTheme();
  const win = useWindowDimensions();
  const type: NavigationSuiteType = navigationSuiteType(width ?? win.width, height ?? win.height, {drawerWhenExpanded});

  const navState = {
    ...(activeKey !== undefined ? {activeKey} : {}),
    ...(onChange ? {onChange} : {}),
    ...(accessibilityLabel !== undefined ? {accessibilityLabel} : {}),
  };

  const nav =
    type === 'bar' ? (
      <NavigationBar destinations={destinations} {...navState} />
    ) : type === 'drawer' ? (
      <NavigationDrawer
        {...(drawerHeadline !== undefined ? {headline: drawerHeadline} : {})}
        sections={[{items: destinations.map((d) => ({key: d.key, label: d.label, icon: d.icon, badge: d.badge}))}]}
        {...navState}
      />
    ) : (
      <WideNavigationRail items={destinations} {...navState} />
    );

  return (
    <View style={[type === 'bar' ? styles.column : styles.row, {backgroundColor: colors.background}, style]}>
      {type === 'bar' ? null : nav}
      <View style={styles.content}>{children}</View>
      {type === 'bar' ? nav : null}
    </View>
  );
}
