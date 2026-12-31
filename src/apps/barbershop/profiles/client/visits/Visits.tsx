import React from 'react';
import {View, Text, FlatList} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {Icon} from '../../../../../components/core/Icon';
import {Tabs} from '../../../../../components/navigation/Tabs';
import {AppointmentCard} from '../../../../../components/collections/AppointmentCard';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {Banner} from '../../../../../components/collections/Banner';
import {BottomSheet} from '../../../../../components/sheets/BottomSheet';
import {Countdown} from '../../../../../components/collections/Countdown';
import {useAppNav, useAppState, WithOverlay} from '../../../../_shared';
import {queries, ui, model} from '../../../features/engine/engine';
import {money, timeOf, weekdayOf, dayOf, dateOf, personName} from '../../../features/ui/fmt';
import {useSuite, useGap} from '../../../features/suite/suite';
import {Tonal, Tap, VisitStatus, visitStatusLabel} from '../../../features/ui/ui';
import {useVisits, liveStatus, type Visit, holdsOf} from './visitList';
import type {ClientState, SessionBooking} from '../state';
import {useToast, undoToast, initialBook} from '../state';
import bookModel from '../booking/bookModel';

const TABS: {key: ClientState['tab']; label: string}[] = [{key: 'upcoming', label: 'Upcoming'}, {key: 'past', label: 'Past'}, {key: 'waitlist', label: 'Waitlist'}];

/**
 * One visit as an AppointmentCard (engine statuses mapped by `ui.cardStatus`). The card keeps the client name in a column
 * between the time and the price, which is under 60dp wide on a phone, so below 480dp wide a compact row of the same facts
 * is used instead (a library gap, see the pull request).
 */
function VisitCard({v, names}: {v: Visit; names: Map<string, string[]>}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const nav = useAppNav();
  const [w, setW] = React.useState(0);
  const [cancelled] = useAppState<ClientState, string[]>((x) => x.cancelled);
  const barber = s.ds.memberships.find((m) => m.id === v.membershipId);
  const barberName = barber ? personName(s.ds, barber.personId) : undefined;
  const status = liveStatus(v, s.nowMs, cancelled.includes(v.id));
  const services = v.session ? v.session.items.map((i) => i.name) : names.get(v.id) ?? [];
  /* The compact row's lines. Its name is the same strings in the same order, so what is seen is what is said (WCAG 2.5.3);
     the empty absolute Texts between them keep the visible text from running together ("9:00 AMConfirmed"). */
  const when = `${dayOf(v.startMs, s.tz)}, ${timeOf(v.startMs, s.tz)}`;
  const what = services.join(' and ');
  const facts = `${barberName ?? 'Your barber'}, ${Math.round((v.endMs - v.startMs) / 60000)} min, ${money(v.totalCents, s.currency)}`;
  const gap = <Text style={{position: 'absolute'}}>{' '}</Text>;
  const open = () => nav.push({screen: 'visit', params: {id: v.id}, title: 'Your visit'});
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}>
      {w > 0 && w < 480 ? (
        <Tap label={[when, visitStatusLabel(status), what, facts].filter(Boolean).join(', ')} onPress={open}
          style={{backgroundColor: colors.surfaceContainerLow, padding: 12, gap: 6}}>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
            <Text style={[typescale.titleMedium, {color: colors.onSurface, flexShrink: 1}]}>{when}</Text>
            {gap}
            <VisitStatus status={status} />
          </View>
          {gap}
          <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{what}</Text>
          {gap}
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{facts}</Text>
        </Tap>
      ) : (
        <AppointmentCard
          start={new Date(v.startMs).toISOString()} minutes={Math.round((v.endMs - v.startMs) / 60000)} client={{name: `${s.client.customer.firstName} ${s.client.customer.lastName}`}}
          services={services} staff={barberName} status={ui.cardStatus(status)} price={v.totalCents / 100} currency={s.currency} timeZone={s.tz} locale="en-US" onPress={open} />
      )}
    </View>
  );
}

/** A time that opened up for the client: accept in one tap while the window runs. */
function OfferSheet({onClose, onNext}: {onClose: () => void; onNext: () => void}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [st, set, store] = useAppState<ClientState>();
  const o = st.offer;
  if (!o) return null;
  const barber = personName(s.ds, s.barbers.find((m) => m.id === o.membershipId)?.personId ?? '');
  const entry = st.waitlist.find((w) => w.id === o.entryId);
  const duration = Math.round((o.endMs - o.startMs) / 60000);
  const accept = () => {
    // Refuse a second accept from a stale handler: the live store must still hold this offer (the first accept clears it).
    if (!ui.claimOffer(() => store.getState().offer, o)) return;
    // Everything below reads the live store: state may have moved since this sheet rendered.
    const cur = store.getState();
    const entry = cur.waitlist.find((w) => w.id === o.entryId);
    // The time stays open to everyone while the client decides: check it again before anything is booked.
    const holds = holdsOf(cur.mine, cur.cancelled, cur.rivals);
    const free = ui.slotsFor(s.ds, {membershipIds: [o.membershipId], durationMin: duration, dayKey: model.localDayKey(s.tz, o.startMs), nowMs: s.nowMs, holds}).find((x) => x.startMs === o.startMs);
    const check = free ? ui.confirmCheck(s.ds, {membershipId: o.membershipId, chairId: free.chairId, basinId: free.basinId, startMs: o.startMs, endMs: o.endMs}, {holds}) : null;
    if (!free || !check || !check.ok) { set({offer: {...o, taken: true}}); return; }
    const services = s.ds.services.filter((x) => entry?.serviceIds.includes(x.id));
    const quote = ui.quote(s.ds, {serviceIds: services.map((x) => x.id), membershipId: o.membershipId, customerId: s.client.customer.id, startMs: o.startMs, nowMs: s.nowMs});
    const booking: SessionBooking = {id: `s${cur.seq + 1}`, membershipId: o.membershipId, chairId: free.chairId, startMs: o.startMs, endMs: o.endMs, status: 'confirmed', totalCents: quote.totalCents, depositCents: quote.depositCents, policyVersion: quote.policyVersion, customerId: s.client.customer.id, items: quote.items, pending: false, discountReason: null};
    const book = cur.book;
    const reset = bookModel.isFulfilledBy(book, o.entryId) ? {...initialBook, serviceIds: book.serviceIds} : null;
    const index = cur.waitlist.findIndex((w) => w.id === o.entryId);
    set({...(reset ? {book: reset} : null), mine: [...cur.mine, booking], waitlist: cur.waitlist.filter((w) => w.id !== o.entryId), offer: null, seq: cur.seq + 1, tab: 'upcoming', toast: {screen: 'visits', msg: `Booked ${weekdayOf(o.startMs, s.tz)} at ${timeOf(o.startMs, s.tz)} with ${barber}.`, undo: entry && {kind: 'offer', id: booking.id, entry, index, book: reset ? {before: book, after: reset} : undefined}}});
    onClose();
  };
  return (
    <BottomSheet open variant="modal" onDismiss={() => { set({offer: null}); onClose(); }} height={380}>
      <View style={{padding: 20, gap: 12}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>A time opened up</Text>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{`${weekdayOf(o.startMs, s.tz)}, ${dateOf(o.startMs, s.tz)} at ${timeOf(o.startMs, s.tz)} with ${barber}.`}</Text>
        {o.taken ? <Banner tone="error" title="That time was just taken">Someone else booked it while you were deciding. You are still on the waitlist.</Banner> : null}
        <Countdown endsAt={o.startedAt + o.windowMin * 60000} duration={o.windowMin * 60000} format={(t) => `Offer ends in ${t}`} onExpired={() => set({offer: null})} />
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>The time stays open to everyone while you decide. If you do not answer, the next person in line gets it.</Text>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Button variant="text" size="m" onPress={() => set({rivals: [...st.rivals, ui.holdOf(o)]})}>Demo: another client takes it</Button>
          {o.taken ? <Button variant="filled" size="m" onPress={onNext}>Offer me the next free time</Button> : <Button variant="filled" size="m" icon={<Icon name="check" />} onPress={accept}>Book it</Button>}
          <Button variant="text" size="m" onPress={() => { set({offer: null}); onClose(); }}>{o.taken ? 'Stay on the waitlist' : 'No thanks'}</Button>
        </View>
      </View>
    </BottomSheet>
  );
}

export function Visits() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const nav = useAppNav();
  const gap = useGap();
  const [st, set] = useAppState<ClientState>();
  const v = useVisits();
  const {toast} = useToast('visits');
  const names = React.useMemo(() => {
    const m = new Map<string, string[]>();
    for (const i of s.ds.appointmentItems) { const l = m.get(i.appointmentId); if (l) l.push(i.nameSnapshot); else m.set(i.appointmentId, [i.nameSnapshot]); }
    return m;
  }, [s.ds]);
  const openOffer = (afterMs = -Infinity) => {
    const e = st.waitlist[0];
    if (!e) return;
    // A time freed by someone cancelling: build the offer with the engine (30 minute window, 10 inside 24 hours).
    const barber = e.membershipId ?? s.barbers[0].id;
    const dur = s.ds.services.filter((x) => e.serviceIds.includes(x.id)).reduce((a, x) => a + x.durationMin, 0) || 30;
    const holds = holdsOf(st.mine, st.cancelled, st.rivals);
    let free;
    for (let d = 0; d < 7 && !free; d++) free = ui.slotsFor(s.ds, {membershipIds: [barber], durationMin: dur, dayKey: model.addDays(e.fromDay, d), nowMs: s.nowMs, holds}).find((x) => x.startMs > afterMs);
    if (!free) { set({offer: null, toast: {screen: 'visits', msg: 'No other free time this week. You stay on the waitlist.'}}); return; }
    const offer = queries.buildOffer(s.ds, {membershipId: free.membershipId, startMs: free.startMs, endMs: free.endMs, origin: 'cancellation', asOfMs: s.nowMs}, e.id, ui.policyAt(s.ds, 1));
    set({offer: {entryId: e.id, membershipId: free.membershipId, startMs: free.startMs, endMs: free.endMs, windowMin: Number(offer.windowMin), startedAt: Date.now()}});
  };
  const rows = st.tab === 'upcoming' ? v.upcoming : st.tab === 'past' ? v.past : [];
  const tabs = <View style={{paddingHorizontal: 16, paddingTop: 8}}><Tabs variant="primary" tabs={TABS} activeKey={st.tab} onChange={(k) => { const t = TABS.find((x) => x.key === k); if (t) set({tab: t.key}); }} /></View>;
  if (s.client.isNew && !st.mine.length && st.tab !== 'waitlist') {
    return (
      <View style={{flex: 1}}>
        {tabs}
        <EmptyState variant="empty" headline="No visits yet" body="Your first visit shows up here, with the price and the cancellation deadline." action={{label: 'Book a visit', onPress: () => nav.select('book')}} />
      </View>
    );
  }
  return (
    <WithOverlay overlay={st.offer ? <OfferSheet onClose={() => undefined} onNext={() => openOffer(st.offer?.startMs)} /> : null}>
      {tabs}
      {st.tab === 'waitlist' ? (
        <View style={{flex: 1, padding: 16, gap}}>
          {st.waitlist.length === 0 ? <EmptyState variant="empty" compact headline="You are not on a waitlist" body="When a time you want is taken, join the waitlist from the booking screen." action={{label: 'Book a visit', onPress: () => nav.select('book')}} /> : null}
          {st.waitlist.map((w) => (
            <Tonal key={w.id} style={{gap: 8}}>
              <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{`Number ${w.position} in line`}</Text>
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${w.membershipId ? personName(s.ds, s.barbers.find((m) => m.id === w.membershipId)?.personId ?? '') : 'Any barber'}, ${s.ds.services.filter((x) => w.serviceIds.includes(x.id)).map((x) => x.name).join(', ')}, from ${dateOf(model.zonedToUtc(s.tz, w.fromDay, 12 * 60), s.tz)} to ${dateOf(model.zonedToUtc(s.tz, w.toDay, 12 * 60), s.tz)}.`}</Text>
              <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
                <Button variant="tonal" size="m" icon={<Icon name="notifications_active" />} onPress={() => openOffer()}>Demo: a time opens up</Button>
                <Button variant="text" size="m" onPress={() => set({waitlist: st.waitlist.filter((x) => x.id !== w.id), toast: {screen: 'visits', msg: 'You left the waitlist.'}})}>Leave the waitlist</Button>
              </View>
            </Tonal>
          ))}
          {toast ? <Banner tone="info">{toast.msg}</Banner> : null}
        </View>
      ) : (
        <FlatList
          data={rows} keyExtractor={(x) => x.id} initialNumToRender={8} windowSize={7}
          ListHeaderComponent={<View style={{gap: 4, paddingBottom: 8}}>
            {toast ? <Banner tone="success" actions={toast.undo ? [{label: 'Undo', onPress: () => undoToast(st, set)}] : []}>{toast.msg}</Banner> : null}
            <Text accessibilityLiveRegion="polite" style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{st.tab === 'past' ? `${v.past.length} past visits, ${money(v.past.filter((x) => x.status === 'done').reduce((a, x) => a + x.totalCents, 0), s.currency)} spent.` : `${v.upcoming.length} upcoming.`}</Text>
          </View>}
          ListEmptyComponent={<EmptyState variant="empty" compact headline={st.tab === 'past' ? 'No past visits' : 'Nothing booked'} body={st.tab === 'past' ? 'Finished visits show up here.' : 'Book your next visit in four steps.'} action={st.tab === 'upcoming' ? {label: 'Book a visit', onPress: () => nav.select('book')} : undefined} />}
          renderItem={({item}) => <View style={{paddingBottom: 12}}><VisitCard v={item} names={names} /></View>}
          contentContainerStyle={{padding: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}} style={{flex: 1}} />
      )}
    </WithOverlay>
  );
}

