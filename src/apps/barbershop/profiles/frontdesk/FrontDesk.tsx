import React from 'react';
import {View, Text, Platform, useWindowDimensions} from '../../../../rn';
import {useTheme} from '../../../../theme/ThemeContext';
import {Button} from '../../../../components/buttons/Button';
import {useSuite} from '../../features/suite/suite';
import {Tap} from '../../features/ui/ui';
import session, {type FrontAction, type FrontState} from './session';
import type {Line} from './frontDeskModel';
import {avgServiceMin, visitsOn, type VisitRow} from './frontDeskData';
import {Floor} from './Floor';
import {Calendar} from './Calendar';
import {Checkout} from './Checkout';
import {Clients} from './Clients';

export type FrontTab = 'floor' | 'calendar' | 'checkout' | 'clients';
const TABS: {key: FrontTab; label: string}[] = [
  {key: 'floor', label: 'Floor'}, {key: 'calendar', label: 'Calendar'}, {key: 'checkout', label: 'Checkout'}, {key: 'clients', label: 'Clients'},
];

type Action = FrontAction | {type: 'undo'};
const reducer = (state: FrontState, action: Action): FrontState => (action.type === 'undo' ? session.undo(state) : session.apply(state, action));

/** The front desk persona: Floor, Calendar, Checkout and Clients over one shared session. Shop-wide, so no barber is chosen. */
export function FrontDeskView({onSwitch}: {onSwitch: () => void}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  /* Equal tabs until a label needs more. On the web the label's longest word sets the floor; a device has no such
     floor, so above the normal text size each tab there is sized from its label. */
  const largeText = useWindowDimensions().fontScale > 1;
  const tabSize = {flexBasis: largeText ? 'auto' as const : 88, minWidth: Platform.OS === 'web' ? 'min-content' : 88, paddingHorizontal: largeText ? 8 : 0};
  const [tab, setTab] = React.useState<FrontTab>('floor');
  const [state, dispatch] = React.useReducer(reducer, undefined, () => session.initial());
  const [message, setMessage] = React.useState('');
  /** The working day is the suite's day (the same one the barber calls Today). Floor and Checkout always show it; Calendar moves between days. */
  const workingDay = s.startDay;
  const [dayKey, setDayKey] = React.useState(workingDay);
  /** Rows carry the session status (check-ins and no-shows of this session), so every chip shows what the desk did. */
  const withSession = (rows: VisitRow[]): VisitRow[] => rows.map((v) => ({...v, status: session.statusOf(state, v)}));
  const floorVisits: VisitRow[] = React.useMemo(() => withSession(s.viewState === 'empty' ? [] : visitsOn(s.ds, workingDay)), [s.ds, s.viewState, workingDay, state]);
  const dayVisits: VisitRow[] = React.useMemo(() => withSession(s.viewState === 'empty' ? [] : visitsOn(s.ds, dayKey)), [s.ds, s.viewState, dayKey, state]);
  const avgMin = React.useMemo(() => avgServiceMin(s.ds), [s.ds]);

  /** Runs one action and announces the result (never an older one); a refused action says so. */
  const run = (action: FrontAction, done: string, refused: string) => {
    if (session.apply(state, action) === state) { setMessage(refused); return; }
    dispatch(action);
    setMessage(`${done} Undo is available.`);
  };
  const checkIn = (v: VisitRow) => run(session.actionFor(v, state, 'checkIn'), `${v.client} checked in.`, `${v.client} cannot be checked in from ${v.status.replace('_', ' ')}.`);
  const noShow = (v: VisitRow) => run(session.actionFor(v, state, 'noShow'), `${v.client} marked as no-show.`, `${v.client} cannot be marked as no-show from ${v.status.replace('_', ' ')}.`);
  const addWalkIn = (name: string) => run({type: 'walkIn', name}, `Walk-in ${name} added.`, 'That name cannot be used. Use 1 to 40 plain characters.');
  const serve = (id: string, name: string) => run({type: 'serve', id}, `${name} marked served.`, `${name} is no longer waiting.`);
  const leave = (id: string, name: string) => run({type: 'leave', id}, `${name} marked left.`, `${name} is no longer waiting.`);
  const pay = (id: string, totalCents: number, lines: Line[]) => {
    const visit = floorVisits.find((v) => v.id === id);
    run({type: 'pay', id, totalCents, lines}, `Payment recorded in this session only for ${visit?.client ?? 'the visit'}. No card was charged.`, 'This visit is already paid or the amounts do not add up.');
  };

  const undoLast = () => {
    const top = state.undo[state.undo.length - 1];
    if (!top) return;
    dispatch({type: 'undo'});
    setMessage('Last action undone.');
  };

  return (
    <View style={{flex: 1}}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Front desk sections" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16, paddingBottom: 8}}>
        {TABS.map((t) => (
          <Tap key={t.key} role="radio" checked={tab === t.key} label={t.label} onPress={() => setTab(t.key)} radius={999}
            style={{minHeight: 48, flexGrow: 1, ...tabSize, justifyContent: 'center', alignItems: 'center', backgroundColor: tab === t.key ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
            <Text style={[typescale.labelLarge, {color: tab === t.key ? colors.onSecondaryContainer : colors.onSurface}]}>{t.label}</Text>
          </Tap>
        ))}
      </View>
      {tab === 'floor' ? <Floor visits={floorVisits} state={state} nowMs={s.nowMs} tz={s.tz} avgMin={avgMin} barbers={s.barbers.length}
          onCheckIn={checkIn} onNoShow={noShow} onWalkIn={addWalkIn} onServe={serve} onLeave={leave} />
        : tab === 'calendar' ? <Calendar visits={dayVisits} dayKey={dayKey} tz={s.tz} onDay={setDayKey} />
        : tab === 'checkout' ? <Checkout visits={floorVisits} state={state} tz={s.tz} currency={s.currency} onPay={pay} />
        : <Clients />}
      <View style={{width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 16, gap: 8}}>
        <View accessibilityLiveRegion="polite" accessibilityRole="text">
          {message ? <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{message}</Text> : null}
        </View>
        <View style={{minHeight: 48, justifyContent: 'center'}}>
          <Button variant="text" size="s" onPress={undoLast} disabled={state.undo.length === 0}>Undo last action</Button>
        </View>
        <View style={{minHeight: 48, justifyContent: 'center'}}>
          <Button variant="tonal" size="s" onPress={onSwitch}>Switch shop or view</Button>
        </View>
      </View>
    </View>
  );
}
