import React from 'react';
import {View, Text, ScrollView} from '../../../../rn';
import {useTheme} from '../../../../theme/ThemeContext';
import {Button} from '../../../../components/buttons/Button';
import {useSuite} from '../../features/suite/suite';
import {Tap, Tonal} from '../../features/ui/ui';
import {model} from '../../features/engine/engine';
import session, {type SessionAction, type SessionState} from './session';
import type {Membership} from '../../features/engine/generate';
import {Today, type Act} from './agenda/Today';
import {Week} from './agenda/Week';
import {Queue} from './queue/Queue';
import {Clients} from './clients/Clients';
import {Me} from './me/Me';

export type BarberTab = 'today' | 'week' | 'queue' | 'clients' | 'me';
const TABS: {key: BarberTab; label: string}[] = [
  {key: 'today', label: 'Today'}, {key: 'week', label: 'Week'}, {key: 'queue', label: 'Queue'}, {key: 'clients', label: 'Clients'}, {key: 'me', label: 'Me'},
];

type Action = SessionAction | {type: 'undo'};
const reducer = (state: SessionState, action: Action): SessionState => (action.type === 'undo' ? session.undo(state) : session.apply(state, action));

const DONE: Record<string, string> = {checkIn: 'Checked in', noShow: 'Marked as no-show'};

/** The barber persona: the first active barber of the shop. Sessions (check-ins, walk-ins, queue marks) live in memory only. */
export function BarberView({onSwitch, initialTab = 'today'}: {onSwitch: () => void; initialTab?: BarberTab}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const me: Membership | undefined = s.barbers[0];
  const [tab, setTab] = React.useState<BarberTab>(initialTab);
  const [state, dispatch] = React.useReducer(reducer, undefined, () => session.initial());
  const [message, setMessage] = React.useState('');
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
  const todayKey = model.localDayKey(tz, s.nowMs);

  /** Runs one session action and announces the result (never an older one); a refused action says so. */
  const run = (action: SessionAction, done: string, refused: string) => {
    if (session.apply(state, action) === state) { setMessage(refused); return; }
    dispatch(action);
    setMessage(`${done} Undo is available.`);
  };

  /** Announces the result of a check-in or no-show press. */
  const act: Act = (type, visit, name) => {
    const action = session.actionFor(visit, state, type);
    run(action, `${DONE[type]} ${name}.`, `That visit cannot be changed from ${visit.status.replace('_', ' ')}.`);
  };
  const addWalkIn = (name: string) => run({type: 'walkIn', name}, `Walk-in ${name} added.`, 'That name cannot be used. Use 1 to 40 plain characters.');
  const serve = (id: string, name: string) => run({type: 'serve', id}, `${name} marked served.`, `${name} is no longer waiting.`);
  const leave = (id: string, name: string) => run({type: 'leave', id}, `${name} marked left.`, `${name} is no longer waiting.`);

  const undoLast = () => {
    const top = state.undo[state.undo.length - 1];
    if (!top) return;
    const said = top.kind === 'walkIn' ? 'Walk-in removed.' : top.kind === 'queue' ? 'Queue mark undone.' : state.overrides[top.id] === 'no_show' ? 'No-show undone.' : 'Check-in undone.';
    dispatch({type: 'undo'});
    setMessage(said);
  };

  return (
    <View style={{flex: 1}}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Barber sections" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16, paddingBottom: 8}}>
        {TABS.map((t) => (
          <Tap key={t.key} role="radio" checked={tab === t.key} label={t.label} onPress={() => setTab(t.key)} radius={999}
            style={{minHeight: 48, flexGrow: 1, flexBasis: 88, justifyContent: 'center', alignItems: 'center', backgroundColor: tab === t.key ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
            <Text style={[typescale.labelLarge, {color: tab === t.key ? colors.onSecondaryContainer : colors.onSurface}]}>{t.label}</Text>
          </Tap>
        ))}
      </View>
      {tab === 'today' ? <Today membershipId={membershipId} dayKey={s.startDay} todayKey={todayKey} nowMs={s.nowMs} tz={tz} session={state} act={act} />
        : tab === 'week' ? <Week membershipId={membershipId} dayKey={weekDay} todayKey={todayKey} onDay={setWeekDay} tz={tz} session={state} />
        : tab === 'queue' ? <Queue membershipId={membershipId} dayKey={todayKey} tz={tz} nowMs={s.nowMs} session={state} onAdd={addWalkIn} onServe={serve} onLeave={leave} />
        : tab === 'clients' ? <Clients membershipId={membershipId} tz={tz} />
        : <Me membershipId={membershipId} nowMs={s.nowMs} tz={tz} />}
      <View style={{width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 16, gap: 8}}>
        <View accessibilityLiveRegion="polite" accessibilityRole="text">
          {message ? <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{message}</Text> : null}
        </View>
        <Button variant="text" size="s" onPress={undoLast} disabled={state.undo.length === 0}>Undo last action</Button>
        <Button variant="tonal" size="s" onPress={onSwitch}>Switch shop or view</Button>
      </View>
    </View>
  );
}
