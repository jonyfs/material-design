import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {timelineItemLabel, type TimelineLabels} from './timeCopy';

/**
 * What happened, in order — an order's progress, an appointment's history, an audit log.
 *
 * Not a chart: `TimelineChart` plots spans on a time axis; this is a vertical list of EVENTS where the
 * text matters more than the scale. Each event has a status that picks the node: `done` (filled), `current`
 * (ringed — the one place the eye should land), `upcoming` (outline) and `error`. Only one `current` makes
 * sense; two reads as a bug in the order's state.
 *
 * It is a list, announced as one, and each item reads time, title and status together so the order is
 * not carried by the connecting line alone.
 */
export interface TimelineEvent { key: string; title: string; time?: string; body?: string; icon?: string; status?: 'done' | 'current' | 'upcoming' | 'error'; }
export interface TimelineProps {
  events: TimelineEvent[];
  /** Status words read in each item's accessible name. Defaults: 'in progress', 'done', 'upcoming', 'error'. An explicit '' drops the word. */
  labels?: Partial<TimelineLabels>;
  style?: object;
}

export function Timeline({events = [], labels, style}: TimelineProps) {
  const {colors, typescale} = useTheme();
  return (
    <View accessibilityRole="list" style={style}>
      {events.map((e, i) => {
        const st = e.status || 'done';
        const last = i === events.length - 1;
        const tone = st === 'error' ? colors.error : st === 'upcoming' ? colors.outline : colors.primary;
        const filled = st === 'done' || st === 'error';
        return (
          <View key={e.key} accessibilityRole="listitem" accessibilityLabel={timelineItemLabel(e, labels)} style={styles.item}>
            <View style={styles.rail}>
              <View style={[styles.node, {borderColor: tone, backgroundColor: filled ? tone : colors.surface,
                borderWidth: st === 'current' ? 4 : 2}]}>
                {e.icon && filled ? <Icon name={e.icon} size={12} color={st === 'error' ? colors.onError : colors.onPrimary} /> : null}
              </View>
              {!last ? <View style={[styles.line, {backgroundColor: st === 'upcoming' ? colors.outlineVariant : colors.primary}]} /> : null}
            </View>
            <View style={[styles.text, last ? null : {paddingBottom: 20}]}>
              <View style={styles.head}>
                <Text style={[typescale.titleSmall, {flex: 1, color: st === 'upcoming' ? colors.onSurfaceVariant : colors.onSurface}]}>{e.title}</Text>
                {e.time ? <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, fontVariant: ['tabular-nums']}]}>{e.time}</Text> : null}
              </View>
              {e.body ? <Text style={[typescale.bodyMedium, {color: st === 'error' ? colors.error : colors.onSurfaceVariant}]}>{e.body}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {flexDirection: 'row', gap: 14},
  rail: {width: 20, alignItems: 'center'},
  node: {width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  line: {width: 2, flex: 1, marginVertical: 2},
  text: {flex: 1, minWidth: 0, gap: 2, paddingTop: 0},
  head: {flexDirection: 'row', alignItems: 'baseline', gap: 8},
});
