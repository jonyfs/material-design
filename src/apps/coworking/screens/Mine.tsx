import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Snackbar} from '../../../components/collections/Snackbar';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {Calendar} from '../../../components/expressive/Calendar';
import {Tabs} from '../../../components/navigation/Tabs';
import {ScreenScroll, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {fmtH, isoAt, logic, today, spaceById} from '../data';
import type {DeskState} from '../state';
import {KV, Muted} from '../ui';

export function Mine() {
  const nav = useAppNav();
  const [s, set] = useAppState<DeskState>();
  const active = s.bookings.filter((b) => b.status === 'active');
  const list = active.filter((b) => (s.bTab === 'up' ? b.day >= today : b.day < today)).sort((a, b) => (s.bTab === 'up' ? a.day.localeCompare(b.day) : b.day.localeCompare(a.day)));
  const cancel = (id: string) => set({bookings: s.bookings.map((b) => (b.id === id ? {...b, status: 'cancelled'} : b)), undoId: id, snack: 'Booking cancelled'});
  const undo = () => set({bookings: s.bookings.map((b) => (b.id === s.undoId ? {...b, status: 'active'} : b)), undoId: null, snack: null});
  return (
    <View style={{flex: 1}}>
      <Tabs variant="primary" activeKey={s.bTab} onChange={(k) => set({bTab: k})} tabs={[{key: 'up', label: 'Upcoming'}, {key: 'past', label: 'Past'}, {key: 'cal', label: 'Calendar'}]} />
      <ScreenScroll maxWidth={760}>
        {s.bTab === 'cal' ? (
          <Calendar accessibilityLabel="My bookings calendar" readOnly sidebar={false} height={480} defaultView="month" defaultDate={today} locale="en-US" timeZone="UTC"
            events={active.map((b) => ({id: b.id, title: spaceById(b.space).name, start: isoAt(b.day, b.start), end: isoAt(b.day, b.end)}))} onEventClick={(o) => nav.push({screen: 'booking', params: {id: String(o.id)}, title: 'Booking'})} />
        ) : list.length === 0 ? (
          <EmptyState variant="empty" headline={s.bTab === 'up' ? 'No upcoming bookings' : 'No past bookings'} body="Book a desk or a room to see it here." action={{label: 'Book a space', onPress: () => nav.select('book')}} />
        ) : (
          <>
            <Muted>{s.bTab === 'up' ? 'Swipe a booking to cancel it, or open it for details.' : 'Your recent visits.'}</Muted>
            {list.map((b) => {
              const sp = spaceById(b.space);
              const card = (
                <AppointmentCard start={isoAt(b.day, b.start)} minutes={(b.end - b.start) * 60} timeZone="UTC" locale="en-US" client={{name: 'You'}} services={[sp.name]} staff={`Floor ${sp.floor}`}
                  status={s.bTab === 'up' ? 'confirmed' : 'done'} price={logic.cost(sp, b.start, b.end, s.member)} currency="USD" onPress={() => nav.push({screen: 'booking', params: {id: b.id}, title: sp.name})}
                  labels={{to: 'to', with: 'on'}} />
              );
              return s.bTab === 'up' ? <SwipeableRow key={b.id} actions={[{key: 'cancel', label: 'Cancel', icon: 'cancel', destructive: true, onPress: () => cancel(b.id)}]}>{card}</SwipeableRow> : <View key={b.id}>{card}</View>;
            })}
          </>
        )}
        <Snackbar inline open={!!s.snack && !!s.undoId} action={{label: 'Undo', onPress: undo}} onDismiss={() => set({snack: null, undoId: null})}>{s.snack ?? ''}</Snackbar>
      </ScreenScroll>
    </View>
  );
}

export function BookingDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<DeskState>();
  const b = s.bookings.find((x) => x.id === route.params?.id) ?? s.bookings[0];
  const sp = spaceById(b.space);
  const upcoming = b.status === 'active' && b.day >= today;
  return (
    <ScreenScroll maxWidth={560}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{sp.name}</Text>
      <View>
        <KV k="Day" v={f.formatDay(new Date(`${b.day}T00:00:00Z`))} />
        <KV k="Time" v={`${fmtH(b.start)} to ${fmtH(b.end)}`} />
        <KV k="Floor" v={String(sp.floor)} />
        <KV k="Price" v={f.money(logic.cost(sp, b.start, b.end, s.member))} />
        <KV k="Status" v={b.status === 'cancelled' ? 'Cancelled' : upcoming ? 'Confirmed' : 'Completed'} />
      </View>
      {upcoming ? <Button variant="outlined" size="m" onPress={() => { set({bookings: s.bookings.map((x) => (x.id === b.id ? {...x, status: 'cancelled'} : x)), undoId: b.id, snack: 'Booking cancelled'}); nav.back(); }}>Cancel booking</Button> : null}
      {b.status === 'cancelled' ? <Button variant="filled" size="m" onPress={() => set({bookings: s.bookings.map((x) => (x.id === b.id ? {...x, status: 'active'} : x))})}>Restore booking</Button> : null}
    </ScreenScroll>
  );
}
