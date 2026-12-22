import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import type {AccessibilityRole, Role} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {spaceKeyHandler} from './space-key.js';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * Pick one or more services, with the duration and the price adding up as you go.
 *
 * The running total is the point. A client choosing cut + beard + eyebrows needs to know it is 75 minutes
 * and R$ 110 before the next screen, not after; a shop owner needs the same sum to block the chair. So the
 * footer is part of the component, announced politely when it changes.
 *
 * Prices go through `Intl.NumberFormat` with the shop's currency — never `"R$" + n` — and a service with
 * `priceFrom` reads "from R$ 40", because a starting price shown as a fixed one is how a shop ends up
 * arguing at the till.
 */
export interface Service { id: string; name: string; minutes: number; price?: number; priceFrom?: boolean; description?: string; }
export interface ServiceSelectProps {
  services: Service[];
  selected?: string[];
  onChange?: (ids: string[]) => void;
  multiple?: boolean;
  currency?: string;
  locale?: string;
  showTotal?: boolean;
  style?: object;
}

export const formatDuration = (min: number) => (min < 60 ? min + ' min' : Math.floor(min / 60) + 'h' + (min % 60 ? ' ' + (min % 60) + 'min' : ''));

export function ServiceSelect({services = [], selected = [], onChange, multiple = true, currency = 'BRL', locale, showTotal = true, style}: ServiceSelectProps) {
  const {colors, typescale, shape} = useTheme();
  const money = React.useMemo(() => new Intl.NumberFormat(locale, {style: 'currency', currency, maximumFractionDigits: 0}), [locale, currency]);
  const toggle = (id: string) => {
    const on = selected.includes(id);
    onChange?.(multiple ? (on ? selected.filter((x) => x !== id) : [...selected, id]) : (on ? [] : [id]));
  };
  const picked = services.filter((s) => selected.includes(s.id));
  const mins = picked.reduce((a, s) => a + s.minutes, 0);
  const total = picked.reduce((a, s) => a + (s.price || 0), 0);
  const from = picked.some((s) => s.priceFrom);
  const totalText = (from ? 'from ' : '') + money.format(total);
  return (
    <View style={style}>
      {/* Checkboxes go in a group (a list would need listitems), radios in a radiogroup. 'group' is in RN's `Role`
          union, not `AccessibilityRole`, hence the cast, as in SegmentedButton. */}
      <View accessibilityRole={(multiple ? 'group' : 'radiogroup') as Role as AccessibilityRole} style={styles.list}>
        {services.map((s) => {
          const on = selected.includes(s.id);
          const price = s.price != null ? (s.priceFrom ? 'from ' : '') + money.format(s.price) : '';
          return (
            <Pressable
              key={s.id}
              onPress={() => toggle(s.id)}
              accessibilityRole={multiple ? 'checkbox' : 'radio'}
              accessibilityState={{checked: on}}
              {...webProps(webAria({checked: on}))}
              {...({onKeyDown: spaceKeyHandler(() => toggle(s.id))} as object)}
              accessibilityLabel={[s.name, formatDuration(s.minutes), price].filter(Boolean).join(', ')}
              style={[styles.row, {borderRadius: shape.medium, backgroundColor: on ? colors.secondaryContainer : colors.surfaceContainerLow}]}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={shape.medium} pressed={pressed} hovered={hovered} focused={focused} />
              <View style={[styles.box, {borderRadius: multiple ? 4 : 12, borderColor: on ? colors.primary : colors.outline, backgroundColor: on ? colors.primary : 'transparent'}]}>
                {on ? <Icon name="check" size={16} color={colors.onPrimary} /> : null}
              </View>
              <View style={styles.text}>
                <Text style={[typescale.titleMedium, {color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{s.name}</Text>
                {s.description ? <Text style={[typescale.bodySmall, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{s.description}</Text> : null}
                <Text style={[typescale.bodySmall, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{formatDuration(s.minutes)}</Text>
              </View>
              {price ? <Text style={[typescale.titleSmall, {color: on ? colors.onSecondaryContainer : colors.onSurface, fontVariant: ['tabular-nums']}]}>{price}</Text> : null}
              </>)}
            </Pressable>
          );
        })}
      </View>
      {showTotal && picked.length ? (
        <View accessibilityLiveRegion="polite" style={[styles.total, {borderTopColor: colors.outlineVariant}]}>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>
            {picked.length + (picked.length === 1 ? ' service' : ' services') + ' · ' + formatDuration(mins)}
          </Text>
          <Text style={[typescale.titleMedium, {color: colors.onSurface, fontVariant: ['tabular-nums']}]}>{totalText}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {gap: 8},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingStart: 14, paddingEnd: 16, minHeight: 64},
  box: {width: 22, height: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  text: {flex: 1, minWidth: 0, gap: 2},
  total: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, marginTop: 12, paddingTop: 12},
});
