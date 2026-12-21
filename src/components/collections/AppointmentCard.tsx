import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Avatar} from '../core/Avatar';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {formatTime, formatMoney} from './appointment-format.js';

/**
 * One appointment — the row the barber's day, the owner's agenda and the client's history are made of.
 *
 * Status carries the whole visual hierarchy because it is what the person scanning the day needs first:
 * who is IN THE CHAIR now (primary container, the loudest), who is next (default), what is done (quiet),
 * and what fell through — no-show and cancelled — struck through in the error role so it stays countable
 * without competing with live work.
 *
 * Times are formatted in the shop's `timeZone`. Price is optional, because some roles in a shop are not
 * allowed to see money; omit it rather than masking it, so there is nothing to un-mask.
 */
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'inService' | 'done' | 'noShow' | 'cancelled';
export interface AppointmentCardProps {
  start: string;
  minutes: number;
  client: {name: string; src?: string};
  services: string[];
  staff?: string;
  status?: AppointmentStatus;
  price?: number;
  currency?: string;
  timeZone?: string;
  locale?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
  /** Overrides for the status names and connecting words, for non-English apps. */
  labels?: Partial<Record<AppointmentStatus, string>> & {to?: string; with?: string; min?: string};
  style?: object;
}

const LABEL = {scheduled: 'Scheduled', confirmed: 'Confirmed', inService: 'In progress', done: 'Done', noShow: 'No-show', cancelled: 'Cancelled'};

export function AppointmentCard({
  start, minutes, client, services = [], staff, status = 'scheduled', price, currency = 'BRL',
  timeZone, locale, onPress, trailing, labels = {}, style,
}: AppointmentCardProps) {
  const LB = {...LABEL, to: 'to', with: 'with', min: '{n} min', ...labels};
  const {colors, typescale, shape} = useTheme();
  const s = new Date(start), e = new Date(s.getTime() + minutes * 60000);
  const live = status === 'inService';
  const lost = status === 'noShow' || status === 'cancelled';
  const quiet = status === 'done' || lost;
  const bg = live ? colors.primaryContainer : colors.surfaceContainerLow;
  const fg = live ? colors.onPrimaryContainer : quiet ? colors.onSurfaceVariant : colors.onSurface;
  const sub = live ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  const chip = {
    scheduled: [colors.surfaceContainerHighest, colors.onSurfaceVariant],
    confirmed: [colors.secondaryContainer, colors.onSecondaryContainer],
    inService: [colors.primary, colors.onPrimary],
    done: [colors.surfaceContainerHighest, colors.onSurfaceVariant],
    noShow: [colors.errorContainer, colors.onErrorContainer],
    cancelled: [colors.errorContainer, colors.onErrorContainer],
  }[status];
  const money = price != null ? formatMoney(locale, currency, price) : null;
  const label = [formatTime(locale, timeZone, s) + ' ' + LB.to + ' ' + formatTime(locale, timeZone, e), LB.min.replace('{n}', String(minutes)), client.name, services.join(', '), staff ? LB.with + ' ' + staff : '', LB[status], money].filter(Boolean).join(', ');
  /* The tap target is a layer with no text, laid under the content. The name is the whole card's label, and
     the visible pieces are hidden from accessibility, so the name and the visible text cannot disagree (axe
     label-content-name-mismatch). The trailing slot stays on top and reachable, so its own controls still work. */
  const hidden = {'aria-hidden': true, importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true} as const;
  return (
    <View
      {...(onPress ? {} : {accessibilityRole: 'summary' as const, accessibilityLabel: label})}
      style={[styles.root, {backgroundColor: bg, borderRadius: shape.large}, style]}>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={StyleSheet.absoluteFill}>
          {({pressed, hovered, focused}: PressState) => (
            <StateLayer color={live ? colors.onPrimaryContainer : colors.onSurface} radius={shape.large} pressed={pressed} hovered={hovered} focused={focused} />
          )}
        </Pressable>
      ) : null}
      <View {...hidden} pointerEvents="none" style={styles.group}>
        <View style={styles.time}>
          <Text style={[typescale.titleMedium, {color: fg, fontVariant: ['tabular-nums']}]}>{formatTime(locale, timeZone, s)}</Text>
          <Text style={[typescale.bodySmall, {color: sub, fontVariant: ['tabular-nums']}]}>{LB.min.replace('{n}', String(minutes))}</Text>
        </View>
        <View style={[styles.rule, {backgroundColor: live ? colors.primary : colors.outlineVariant}]} />
        <Avatar name={client.name} src={client.src} size="m" />
        <View style={styles.text}>
          <Text style={[typescale.titleSmall, {color: fg, textDecorationLine: lost ? 'line-through' : 'none'}]}>{client.name}</Text>
          <Text style={[typescale.bodyMedium, {color: sub}]}>{services.join(' · ')}</Text>
          {staff ? (
            <View style={styles.meta}>
              <Icon name="content_cut" size={14} color={sub} />
              <Text style={[typescale.bodySmall, {color: sub}]}>{staff}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.end} pointerEvents="box-none">
        <View {...hidden} pointerEvents="none" style={{alignItems: 'flex-end', gap: 6}}>
          <View style={[styles.chip, {backgroundColor: chip[0], borderRadius: shape.small}]}>
            <Text numberOfLines={1} style={[typescale.labelMedium, {color: chip[1]}]}>{LB[status]}</Text>
          </View>
          {money ? <Text style={[typescale.labelLarge, {color: fg, fontVariant: ['tabular-nums']}]}>{money}</Text> : null}
        </View>
        {trailing}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingStart: 14, paddingEnd: 12, minHeight: 72},
  group: {flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12},
  /* A floor, not a fixed width: a 12-hour time ("03:30 PM") in titleMedium is wider than 52dp and wrapped. */
  time: {minWidth: 52, flexShrink: 0, alignItems: 'flex-start'},
  rule: {width: 3, alignSelf: 'stretch', borderRadius: 2},
  text: {flex: 1, minWidth: 0, gap: 2},
  meta: {flexDirection: 'row', alignItems: 'center', gap: 4},
  /* zIndex: the focus ring raises the tap target to 1, which would otherwise cover the trailing slot's own controls. */
  end: {zIndex: 1, alignItems: 'flex-end', gap: 6, flexShrink: 0, maxWidth: '32%'},
  chip: {paddingHorizontal: 8, paddingVertical: 3},
});
