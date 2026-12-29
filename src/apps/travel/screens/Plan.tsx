import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Rating} from '../../../components/forms/Rating';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {TextField} from '../../../components/forms/TextField';
import {ExpressiveTextField} from '../../../components/expressive/ExpressiveTextField';
import {DatePicker} from '../../../components/expressive/DatePicker';
import {Carousel} from '../../../components/expressive/Carousel';
import {FabMenu} from '../../../components/expressive/FabMenu';
import {MaterialShape} from '../../../components/expressive/MaterialShape';
import {Stepper} from '../../../components/navigation/Stepper';
import {Timeline} from '../../../components/collections/Timeline';
import {Accordion} from '../../../components/collections/Accordion';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, Grid, Placeholder, useAppNav, useAppState, countLabel, fixtures as f, type Route} from '../../_shared';
import {Txt, Row} from '../kit';
import {travel, dests, destOf, usd, total, TAX_BP, FEE, type TravelState} from '../data';

export function Explore() {
  const nav = useAppNav();
  const [s, set] = useAppState<TravelState, TravelState>();
  const q = s.q.trim().toLowerCase();
  const list = dests.filter((d) => !q || `${d.name} ${d.region}`.toLowerCase().includes(q));
  const plan = (id: string) => nav.push({screen: 'newtrip', params: {dest: id}, title: 'Plan a trip'});
  return (
    <ScreenScroll maxWidth={900}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented places and prices.</Txt>
      <ExpressiveTextField label="Where to?" value={s.q} placeholder="Search a place or region" leading={<Icon name="search" />} onChangeText={(t) => set({q: t})} />
      {list.length === 0 ? (
        <EmptyState compact variant="noResults" headline="No places match" body="Try a region such as Coast or Mountains." action={{label: 'Clear search', onPress: () => set({q: ''})}} />
      ) : (
        <>
          <Carousel label="Featured places" variant="multi-browse" items={list.map((d) => ({key: d.id, label: d.name, supporting: `${usd(d.nightly)} a night`, media: <Placeholder seed={d.id} height={220} radius={0} />}))} onSelect={(it) => plan(String(it.key))} />
          <SectionTitle>{`${countLabel(list.length, 'place')} to explore`}</SectionTitle>
          <Grid minItem={260}>
            {list.map((d) => (
              <Card key={d.id} variant="outlined" style={{padding: 16, gap: 4}}>
                <Txt t="titleMedium">{d.name}</Txt>
                <Txt c="onSurfaceVariant">{`${d.region} · from ${usd(d.nightly)} a night`}</Txt>
                <Txt t="bodySmall" c="onSurfaceVariant">{d.blurb}</Txt>
                <Rating readOnly label={`${d.name} rating`} value={d.rating} />
                <Row><Button variant="tonal" size="m" onPress={() => plan(d.id)}>{`Plan a trip to ${d.name}`}</Button></Row>
              </Card>
            ))}
          </Grid>
        </>
      )}
    </ScreenScroll>
  );
}

const STEPS = ['Trip', 'Dates', 'Travellers', 'Review'];

export function NewTrip({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<TravelState, TravelState>();
  const [step, setStep] = React.useState(0);
  const [tried, setTried] = React.useState(false);
  const [form, setForm] = React.useState({name: '', destName: destOf(String(route.params?.dest))?.name ?? '', start: '', end: '', travellers: 2});
  const dest = dests.find((d) => d.name.toLowerCase() === form.destName.trim().toLowerCase());
  const errs = travel.validateTrip({name: form.name, dest: dest?.id ?? '', start: form.start, end: form.end, travellers: form.travellers});
  const n = travel.nights(form.start, form.end);
  const rooms = Math.ceil(form.travellers / 2);
  const price = dest ? travel.stayPrice({nightly: dest.nightly, nights: n, rooms, taxBp: TAX_BP, feePerNight: FEE}) : 0;
  const stepErr = [errs.name || errs.dest, errs.start || errs.end, errs.travellers, ''][step];
  const short = price > s.wallet.USD;
  const next = () => { setTried(true); if (!stepErr) { setStep(step + 1); setTried(false); } };
  const create = () => {
    if (!dest || Object.keys(errs).length || short) return;
    set((st: TravelState) => {
      const id = `tr${st.seq.trip + 1}`;
      const base = dest.nightly * n * rooms;
      const tax = Math.round((base * TAX_BP) / 10000);
      const parts = [base, tax, FEE * n * rooms];
      const booking = {id: `b${st.seq.booking + 1}`, tripId: id, kind: 'Stay' as const, title: `${dest.name} stay, ${countLabel(n, 'night')}`, parts, inDays: Math.max(0, travel.nights('2026-06-15', form.start)), status: 'confirmed' as const, refunded: 0};
      return {
        trips: [...st.trips, {id, destId: dest.id, name: form.name.trim(), start: form.start, end: form.end, travellers: form.travellers}], bookings: [...st.bookings, booking],
        wallet: {...st.wallet, USD: st.wallet.USD - price}, tx: [{id: `x${st.seq.tx + 1}`, label: booking.title, cents: -price, cur: 'USD' as const}, ...st.tx],
        seq: {...st.seq, trip: st.seq.trip + 1, tx: st.seq.tx + 1, booking: st.seq.booking + 1}, itTrip: id,
      };
    });
    nav.back();
    nav.select('trips');
  };
  return (
    <ScreenScroll maxWidth={640}>
      <Stepper steps={STEPS.map((l) => ({label: l}))} active={step} />
      {step === 0 ? (
        <>
          <TextField variant="outlined" label="Trip name" value={form.name} required error={tried && !!errs.name} errorText={errs.name} onChangeText={(t) => setForm({...form, name: t})} />
          <Autocomplete variant="outlined" label="Destination" value={form.destName} minChars={0} error={tried && !!errs.dest} errorText={errs.dest}
            options={dests.map((d) => ({label: d.name, value: d.id, supporting: d.region}))} onChangeText={(t) => setForm({...form, destName: t})} onSelect={(o) => setForm({...form, destName: o.label})} />
        </>
      ) : null}
      {step === 1 ? (
        <>
          <DatePicker range locale="en-US" value={form.start || undefined} rangeEnd={form.end || undefined} month={5} year={2026} isDayDisabled={(d) => (d < '2026-06-15' ? 'Past date' : null)}
            onChange={(sel) => setForm({...form, start: sel.start ?? '', end: sel.end ?? ''})} />
          <Txt c={tried && stepErr ? 'error' : 'onSurfaceVariant'}>{n ? `${countLabel(n, 'night')}: ${form.start} to ${form.end}` : stepErr && tried ? stepErr : 'Pick a start and an end date.'}</Txt>
        </>
      ) : null}
      {step === 2 ? <NumberStepper label="Travellers" min={1} max={9} value={form.travellers} onChange={(v) => setForm({...form, travellers: v})} /> : null}
      {step === 3 ? (
        <>
          <Txt t="titleMedium">{form.name}</Txt>
          <Txt>{`${dest?.name}, ${countLabel(n, 'night')}, ${countLabel(form.travellers, 'traveller')} in ${countLabel(rooms, 'room')}`}</Txt>
          <Txt c="onSurfaceVariant">{`Price ${usd(price)} including tax and fees. Wallet balance ${usd(s.wallet.USD)}. Demo data.`}</Txt>
          {short ? <Banner tone="error" title="Not enough balance">Top up your wallet to book this stay.</Banner> : null}
        </>
      ) : null}
      {tried && stepErr && step !== 1 ? <Txt c="error">{stepErr}</Txt> : null}
      <Row>
        {step > 0 ? <Button variant="outlined" size="m" onPress={() => setStep(step - 1)}>Back</Button> : null}
        {step < 3 ? <Button variant="filled" size="m" onPress={next}>Next</Button> : <Button variant="filled" size="m" disabled={short} onPress={create}>{`Book for ${usd(price)}`}</Button>}
      </Row>
    </ScreenScroll>
  );
}

export function Trips() {
  const nav = useAppNav();
  const [s, set] = useAppState<TravelState, TravelState>();
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={720}>
        <SectionTitle>{countLabel(s.trips.length, 'trip')}</SectionTitle>
        {s.trips.length === 0 ? <EmptyState compact variant="empty" headline="No trips yet" action={{label: 'Explore places', onPress: () => nav.select('explore')}} /> : s.trips.map((t) => {
          const d = destOf(t.destId);
          const nn = travel.nights(t.start, t.end);
          return (
            <Card key={t.id} variant="outlined" style={{padding: 16, gap: 4}}>
              <Row gap={12}>
                <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><MaterialShape size={48} /></View>
                <View style={{flex: 1, minWidth: 140}}>
                  <Txt t="titleMedium">{t.name}</Txt>
                  <Txt c="onSurfaceVariant">{`${d?.name} · ${countLabel(nn, 'night')} · ${countLabel(t.travellers, 'traveller')}`}</Txt>
                  <Txt t="bodySmall" c="onSurfaceVariant">{`${t.start} to ${t.end}`}</Txt>
                </View>
              </Row>
              <Row><Button variant="tonal" size="m" onPress={() => nav.push({screen: 'trip', params: {id: t.id}, title: t.name})}>{`Open ${t.name}`}</Button></Row>
            </Card>
          );
        })}
        <View style={{height: 96}} />
      </ScreenScroll>
      <View pointerEvents="box-none" style={{position: 'absolute', right: 16, bottom: 16}}>
        <FabMenu open={s.fabOpen} onToggle={() => set({fabOpen: !s.fabOpen})} items={[
          {key: 'new', label: 'New trip', icon: <Icon name="add" />, onPress: () => { set({fabOpen: false}); nav.push({screen: 'newtrip', title: 'Plan a trip'}); }},
          {key: 'plan', label: 'Open itinerary', icon: <Icon name="event_note" />, onPress: () => { set({fabOpen: false}); nav.select('itinerary'); }},
        ]} />
      </View>
    </View>
  );
}

export function TripDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<TravelState, TravelState>();
  const t = s.trips.find((x) => x.id === route.params?.id);
  if (!t) return <EmptyState variant="error" headline="Trip not found" action={{label: 'Go back', onPress: nav.back}} />;
  const d = destOf(t.destId);
  const acts = s.activities.filter((a) => a.tripId === t.id).sort((a, b) => a.day - b.day || a.time - b.time);
  const bks = s.bookings.filter((b) => b.tripId === t.id);
  const spent = bks.filter((b) => b.status === 'confirmed').reduce((a, b) => a + total(b), 0);
  return (
    <ScreenScroll maxWidth={640}>
      <Placeholder seed={t.destId} height={120} />
      <Txt t="headlineSmall" role="header">{t.name}</Txt>
      <Txt c="onSurfaceVariant">{`${d?.name} · ${t.start} to ${t.end} · ${countLabel(travel.nights(t.start, t.end), 'night')}`}</Txt>
      <Txt>{`Booked so far: ${usd(spent)}`}</Txt>
      <Row><Button variant="filled" size="m" onPress={() => { set({itTrip: t.id}); nav.select('itinerary'); }}>Open itinerary</Button></Row>
      <Accordion multiple defaultOpen={['plan']} items={[
        {key: 'plan', title: `Plan (${acts.length})`, content: acts.length ? <Timeline events={acts.map((a) => ({key: a.id, title: a.title, time: `Day ${a.day}, ${travel.formatMinutes(a.time)}`, status: 'upcoming' as const}))} /> : <Txt>No activities yet.</Txt>},
        {key: 'bookings', title: `Bookings (${bks.length})`, content: <View style={{gap: 4}}>{bks.map((b) => <Txt key={b.id}>{`${b.title}: ${b.status === 'cancelled' ? 'cancelled' : usd(total(b))}`}</Txt>)}</View>},
      ]} />
      <Txt t="bodySmall" c="onSurfaceVariant">{`Dates are calendar days; ${f.formatDay(f.daysFromAnchor(0))} is today in this demo.`}</Txt>
    </ScreenScroll>
  );
}
