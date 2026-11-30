import React from 'react';
import {View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';

/**
 * Vertical floating toolbar (M3 Expressive): the `Toolbar` turned upright, a 64dp wide pill of actions
 * that floats at the side of the screen, for tall layouts and landscape where a horizontal bar would
 * cover the content.
 *
 * `role="toolbar"` with `aria-orientation="vertical"` and a required `accessibilityLabel`. The actions
 * are the caller's IconButtons, each with its own label, and stay in the tab order in DOM order, top to
 * bottom. The optional `fab` slot sits at the end of the column, set apart by a gap, like the FAB of a
 * horizontal toolbar. Place it absolute in a screen-filling container, outside any ScrollView, offset by
 * the safe area. Vertical placement does not mirror in RTL; the caller chooses the side.
 */
export interface VerticalFloatingToolbarProps {
  children?: React.ReactNode;
  vibrant?: boolean;
  /** Primary action shown after the actions, for example a Fab. */
  fab?: React.ReactNode;
  /** Names the toolbar for assistive technology, for example "Editing tools". */
  accessibilityLabel: string;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {width: 64, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 32, alignSelf: 'flex-start'},
  fab: {marginTop: 8},
});

export function VerticalFloatingToolbar({children, vibrant = false, fab, accessibilityLabel, style}: VerticalFloatingToolbarProps) {
  const {colors, elevation} = useTheme();
  return (
    <View
      accessibilityRole="toolbar"
      accessibilityLabel={accessibilityLabel}
      {...webProps({'aria-orientation': 'vertical'})}
      style={[styles.bar, {backgroundColor: vibrant ? colors.primaryContainer : colors.surfaceContainer}, elevation.level3, style]}>
      {children}
      {fab ? <View style={styles.fab}>{fab}</View> : null}
    </View>
  );
}

/** A thin horizontal rule between groups of actions in the column. */
export function VerticalToolbarDivider({style}: {style?: object}) {
  const {colors} = useTheme();
  return <View accessibilityElementsHidden pointerEvents="none" style={[{width: 24, height: 1, marginVertical: 4, backgroundColor: colors.outlineVariant}, style]} />;
}
