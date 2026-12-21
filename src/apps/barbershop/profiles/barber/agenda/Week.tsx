import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {countLabel} from '../../../../_shared';
import {useTheme} from '../../../../../theme/ThemeContext';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {useSuite} from '../../../features/suite/suite';
import {Block, Tap} from '../../../features/ui/ui';
import {queries, model} from '../../../features/engine/engine';
import session, {type SessionState} from '../session';
import {AgendaRow} from './Row';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The Monday to Sunday week of the barber, a 7-day strip (each day a radio with its visit count), and the chosen day's list. Read only: check-in and no-show happen on Today. */
export function Week({membershipId, dayKey, todayKey, onDay, tz, session: st}: {
  membershipId: string; dayKey: string; todayKey: string; onDay: (day: string) => void; tz: string; session: SessionState;
}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const week = React.useMemo(() => queries.weekAgenda(s.ds, membershipId, dayKey), [s.ds, membershipId, dayKey]);
  const chosen = week.days.find((d) => d.dayKey === dayKey) ?? week.days[0];
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Week</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Days of the week" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {week.days.map((d) => {
          const checked = d.dayKey === dayKey;
          const count = d.entries.length;
          const name = DAY_NAMES[model.weekdayOf(d.dayKey)];
          return (
            <Tap key={d.dayKey} role="radio" checked={checked} label={`${name} ${d.dayKey}, ${countLabel(count, 'visit')}${d.dayKey === todayKey ? ', today' : ''}`} onPress={() => onDay(d.dayKey)} radius={16}
              style={{flexGrow: 1, flexBasis: 96, minHeight: 64, padding: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: checked ? colors.primaryContainer : colors.surfaceContainerHigh}}>
              <Text style={[typescale.labelLarge, {color: checked ? colors.onPrimaryContainer : colors.onSurface}]}>{name}</Text>
              <Text style={[typescale.bodySmall, {color: checked ? colors.onPrimaryContainer : colors.onSurfaceVariant}]}>{countLabel(count, 'visit')}</Text>
            </Tap>
          );
        })}
      </View>
      {chosen && chosen.entries.length > 0 ? (
        <Block title={`${DAY_NAMES[model.weekdayOf(chosen.dayKey)]} ${chosen.dayKey}`}>
          {chosen.entries.map((e) => (
            <AgendaRow key={e.id} id={e.id} startMs={e.startMs} endMs={e.endMs} status={session.statusOf(st, e)} name={e.customerName ?? 'Walk-in'}
              services={e.items.map((i) => i.nameSnapshot)} tz={tz} canAct={false} onCheckIn={() => undefined} onNoShow={() => undefined} />
          ))}
        </Block>
      ) : (
        <EmptyState headline="No visits on this day" body="Pick another day in the strip above." icon="event_available" />
      )}
    </ScrollView>
  );
}
