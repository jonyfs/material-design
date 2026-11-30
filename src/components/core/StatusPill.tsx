import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from './Icon';
import {statusRoles, statusName, type StatusTone} from './statusTone.js';

/**
 * A compact, NON-interactive label that states a status: scheduled, confirmed, cancelled, overdue.
 *
 * It sits between two components that each miss the case. `Badge` only carries a count or a dot, and
 * `Chip` is interactive and 32dp tall, so a status in a list row either lied about being pressable or was
 * rebuilt by hand from a `View` and a surface colour. The pill is 24dp, has no press state and takes its
 * colours only from theme roles (`*Container` with `on*Container`), so every pair holds AA in every
 * palette, mode and contrast level.
 *
 * The tone is never the only carrier of meaning. The accessible name is exactly the label, so a screen
 * reader says "Overdue", not "red". Pass an `icon` when a shape helps a colour-blind reader too; it is
 * decorative and hidden from assistive technology because the label already says the same thing.
 *
 * The label wraps instead of truncating: a status cut to "Awaiting appr..." is worse than a taller pill.
 */
export interface StatusPillProps {
  tone?: StatusTone;
  label: string;
  /** Material Symbol drawn before the label. Decorative. */
  icon?: string;
  /**
   * Replaces the accessible name. Only used when it still contains the visible label (WCAG 2.5.3 label in
   * name), for example `Status: overdue`; otherwise the label is used.
   */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'flex-start', maxWidth: '100%', minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2, paddingStart: 8, paddingEnd: 10},
  rootNoIcon: {paddingStart: 10},
  text: {flexShrink: 1},
});

export function StatusPill({tone = 'neutral', label, icon, accessibilityLabel, style}: StatusPillProps) {
  const {colors, typescale, shape} = useTheme();
  const roles = statusRoles(tone);
  const c = colors as Record<string, string>;
  const fg = c[roles.content];
  /* Without an override the text node already is the name; labelling the wrapper too would only repeat it. */
  const name = statusName(label, accessibilityLabel);
  const override = name !== label ? name : undefined;
  return (
    <View
      accessible={!!override}
      accessibilityRole={override ? 'text' : undefined}
      accessibilityLabel={override}
      style={[styles.root, icon ? null : styles.rootNoIcon, {backgroundColor: c[roles.container], borderRadius: shape.full}, style]}>
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text style={[typescale.labelMedium, styles.text, {color: fg}]}>{label}</Text>
    </View>
  );
}
