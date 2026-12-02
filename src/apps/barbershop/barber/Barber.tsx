import React from 'react';
import {View, Text, ScrollView} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {useSuite} from '../suite';
import {Tap, Tonal} from '../ui';

import session, {type SessionAction, type SessionState} from './session';
import type {Membership} from '../generate';
import {Today} from './Today';
import {Week} from './Week';

export type BarberTab = 'today' | 'week';
const TABS: {key: BarberTab; label: string}[] = [{key: 'today', label: 'Today'}, {key: 'week', label: 'Week'}];

type Action = SessionAction | {type: 'undo'};
const reducer = (state: SessionState, action: Action): SessionState => (action.type === 'undo' ? session.undo(state) : session.apply(state, action));

/** The barber persona: the first active barber of the shop, sessions kept in memory only. Queue, Clients and Me are the next release. */
export function BarberView({onSwitch}: {onSwitch: () => void}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const me: Membership | undefined = s.barbers[0];
  const [tab, setTab] = React.useState<BarberTab>('today');
  const [state, dispatch] = React.useReducer(reducer, undefined, () => session.initial());
  const [weekDay, setWeekDay] = React.useState(s.startDay);
  if (!me) {
    return (
      <ScrollView contentContainerStyle={{padding: 20}}>
        <Tonal style={{gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>No barber is working this shop</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>There is no active barber to show a day for.</Text>
        </Tonal>
      </ScrollView>
    );
  }
  const membershipId = me.id;
  const tz = s.tz;
  return (
    <View style={{flex: 1}}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Barber sections" style={{flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 8}}>
        {TABS.map((t) => (
          <Tap key={t.key} role="radio" checked={tab === t.key} label={t.label} onPress={() => setTab(t.key)} radius={999}
            style={{minHeight: 48, flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: tab === t.key ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
            <Text style={[typescale.labelLarge, {color: tab === t.key ? colors.onSecondaryContainer : colors.onSurface}]}>{t.label}</Text>
          </Tap>
        ))}
      </View>
      {tab === 'today'
        ? <Today membershipId={membershipId} dayKey={s.startDay} nowMs={s.nowMs} tz={tz} session={state} dispatch={dispatch} />
        : <Week membershipId={membershipId} dayKey={weekDay} todayKey={s.startDay} onDay={setWeekDay} tz={tz} session={state} />}
      <View style={{padding: 16, paddingTop: 0}}>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Queue, Clients and Me arrive in the next release.</Text>
        <Button variant="text" size="s" onPress={() => dispatch({type: 'undo'})} disabled={state.undo.length === 0}>Undo last action</Button>
        <Button variant="tonal" size="s" onPress={onSwitch}>Switch shop or view</Button>
      </View>
    </View>
  );
}
