import React from 'react';
import {View, StyleSheet} from '../../rn';
import type {LayoutChangeEvent} from 'react-native';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {Menu} from './Menu';
import {layoutFor} from './actionFit.js';
import {webProps} from '../../webStyle';

/**
 * A row of app bar actions that moves the ones that do not fit into an overflow menu
 * (AppBarRow plus AppBarOverflowIndicator in Compose Material 3).
 *
 * Each action is an icon button with a required `label`, which is both the button's accessible name and
 * the text of its entry in the overflow menu, so an action reads the same wherever it lands. How many
 * fit is measured from the row's own width (`actionFit.js`, unit tested), and the overflow button takes
 * one slot only when something overflows. The menu's open state is local and closes on selection,
 * Escape, Android's back, or when the row grows enough to show everything again.
 *
 * Meant for the `trailing` slot of a top app bar; give it `flex: 1` and end alignment there.
 */
export interface AppBarAction {
  key: string;
  /** Accessible name and overflow menu text. */
  label: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onPress?: () => void;
}
export interface AppBarRowProps {
  actions: AppBarAction[];
  /** Strings for the overflow button. */
  labels?: {overflow?: string};
  style?: object;
}

const DEFAULT_LABELS = {overflow: 'More actions'};
const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flex: 1, minWidth: 0},
  menu: {position: 'absolute', top: 48, end: 0, zIndex: 10},
});

export function AppBarRow({actions, labels, style}: AppBarRowProps) {
  const l = {...DEFAULT_LABELS, ...labels};
  const [width, setWidth] = React.useState<number | undefined>(undefined);
  const [open, setOpen] = React.useState(false);
  const {shown, overflow: overflowing} = layoutFor(width, actions.length, 48);
  const hidden = actions.slice(shown);
  /* Every action fits again: forget the menu, so it does not come back when the row shrinks. */
  if (!overflowing && open) setOpen(false);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} style={[styles.row, style]}>
      {actions.slice(0, shown).map((a) => (
        <View key={a.key} style={{width: 48, height: 48, alignItems: 'center', justifyContent: 'center'}}>
          <IconButton size={48} accessibilityLabel={a.label} icon={a.icon}
            {...(a.disabled !== undefined ? {disabled: a.disabled} : {})}
            {...(a.onPress !== undefined ? {onPress: a.onPress} : {})} />
        </View>
      ))}
      {overflowing ? (
        <View style={{width: 48, height: 48, alignItems: 'center', justifyContent: 'center'}}>
          <IconButton size={48}
            accessibilityLabel={l.overflow}
            icon={<Icon name="more_vert" />}
            onPress={() => setOpen((o) => !o)}
            {...webProps({'aria-haspopup': 'menu', 'aria-expanded': open})}
          />
        </View>
      ) : null}
      {/* Always rendered, so the menu can fade out; it draws nothing while closed. */}
      <Menu
        open={overflowing && open}
        style={styles.menu}
        accessibilityLabel={l.overflow}
        options={hidden.map((a) => ({key: a.key, label: a.label, icon: a.icon, ...(a.disabled !== undefined ? {disabled: a.disabled} : {})}))}
        onSelect={(k) => { actions.find((a) => a.key === k)?.onPress?.(); setOpen(false); }}
        onDismiss={() => setOpen(false)}
      />
    </View>
  );
}
