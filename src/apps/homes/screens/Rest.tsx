import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Checkbox} from '../../../components/forms/Checkbox';
import {Rating} from '../../../components/forms/Rating';
import {Select} from '../../../components/forms/Select';
import {Slider} from '../../../components/forms/Slider';
import {TextField} from '../../../components/forms/TextField';
import {FileUpload} from '../../../components/forms/FileUpload';
import {SignaturePad} from '../../../components/forms/SignaturePad';
import {TimeSlotPicker} from '../../../components/forms/TimeSlotPicker';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {LineChart} from '../../../components/charts/LineChart';
import {DonutChart} from '../../../components/charts/DonutChart';
import {ScreenScroll, SectionTitle, Grid, useAppNav, useAppState, type Route} from '../../_shared';
import {Txt, Row, Stat, Toast} from '../kit';
import {SaveButton, SaveToast} from '../parts';
import {homes, listings, listingOf, dayLabel, type HomesState} from '../data';

export function Saved() {
  const nav = useAppNav();
  const [s, set] = useAppState<HomesState, HomesState>();
  const items = s.saved.map((id) => listingOf(id)!).filter(Boolean);
  const picked = items.filter((l) => s.compare.includes(l.id));
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={800}>
        <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented homes and prices.</Txt>
        <SectionTitle>{homes.plural(items.length, 'saved home')}</SectionTitle>
        {items.length === 0 ? <EmptyState compact variant="empty" icon="favorite" headline="Nothing saved yet" body="Tap the heart on a home to keep it here." action={{label: 'Search homes', onPress: () => nav.select('search')}} /> : items.map((l) => (
          <Card key={l.id} variant="outlined" style={{padding: 16, gap: 4}}>
            <Row gap={8}>
              <View style={{minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center'}}>
                <Checkbox accessibilityLabel={`Compare ${l.title}`} checked={s.compare.includes(l.id)} onChange={(v) => set((st: HomesState) => ({compare: v ? [...st.compare, l.id].slice(-3) : st.compare.filter((x) => x !== l.id)}))} />
              </View>
              <View style={{flex: 1, minWidth: 140}}>
                <Txt t="titleMedium">{l.title}</Txt>
                <Txt c="onSurfaceVariant">{`${homes.formatMoney(l.price)} · ${l.beds} bd · ${l.sqft.toLocaleString('en-US')} sq ft`}</Txt>
              </View>
              <SaveButton id={l.id} scope="saved" />
            </Row>
            <Row><Button variant="text" size="m" onPress={() => { set({current: l.id}); nav.select('listing'); }}>{`Open ${l.title}`}</Button></Row>
          </Card>
        ))}
        {items.length ? <Txt c="onSurfaceVariant">{`Compare up to 3 homes with the checkboxes (${picked.length} selected).`}</Txt> : null}
        {picked.length >= 2 ? (
          <Grid minItem={200}>
            {picked.map((l) => (
              <Card key={l.id} variant="filled" style={{padding: 16, gap: 4}}>
                <Txt t="titleSmall">{l.title}</Txt>
                <Txt>{homes.formatMoney(l.price)}</Txt>
                <Txt c="onSurfaceVariant">{`${homes.formatMoney(homes.pricePerSqft(l.price, l.sqft) * 100)} per sq ft`}</Txt>
                <Txt c="onSurfaceVariant">{`${l.beds} bd, ${l.baths} ba`}</Txt>
                <Txt c="onSurfaceVariant">{l.hoa ? `${homes.formatMoney(l.hoa)} fee per month` : 'No fee'}</Txt>
              </Card>
            ))}
          </Grid>
        ) : null}
      </ScreenScroll>
      <SaveToast scope="saved" />
    </View>
  );
}

export function Tours() {
  const nav = useAppNav();
  const [s, set] = useAppState<HomesState, HomesState>();
  const sorted = [...s.tours].sort((a, b) => a.day - b.day || a.start - b.start);
  const up = sorted.filter((t) => t.day >= 0), past = sorted.filter((t) => t.day < 0);
  const cancel = (id: string) => set((st: HomesState) => {
    const index = st.tours.findIndex((t) => t.id === id);
    return index < 0 ? {} : {tours: st.tours.filter((t) => t.id !== id), seq: {...st.seq, undo: st.seq.undo + 1}, tourUndo: {tour: st.tours[index], index, n: st.seq.undo + 1}};
  });
  const u = s.tourUndo;
  const blocked = u ? homes.tourConflict(s.tours, u.tour) : false;
  const undo = () => set((st: HomesState) => {
    const k = st.tourUndo;
    if (!k || st.tours.some((t) => t.id === k.tour.id) || homes.tourConflict(st.tours, k.tour)) return {tourUndo: null};
    const tours = [...st.tours];
    tours.splice(Math.min(k.index, tours.length), 0, k.tour);
    return {tours, tourUndo: null};
  });
  const row = (t: HomesState['tours'][number]) => {
    const l = listingOf(t.listingId);
    return (
      <Card key={t.id} variant="outlined" style={{padding: 16, gap: 4}}>
        <Txt t="titleMedium">{l?.title ?? 'Home'}</Txt>
        <Txt c="onSurfaceVariant">{`${dayLabel(t.day)}, ${homes.formatMinutes(t.start)} to ${homes.formatMinutes(t.start + t.minutes)}`}</Txt>
        {t.day < 0 ? (
          <Row gap={12}><Txt t="labelLarge">Your rating</Txt><Rating label={`Rate your visit to ${l?.title}`} value={t.rating} onChange={(v) => set((st: HomesState) => ({tours: st.tours.map((x) => (x.id === t.id ? {...x, rating: v === x.rating ? 0 : v} : x))}))} /></Row>
        ) : <Row><Button variant="text" size="m" onPress={() => cancel(t.id)}>{`Cancel tour of ${l?.title}`}</Button></Row>}
      </Card>
    );
  };
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={720}>
        <SectionTitle>{`Upcoming (${up.length})`}</SectionTitle>
        {up.length ? up.map(row) : <EmptyState compact variant="empty" headline="No tours booked" body="Open a home and choose Book a tour." action={{label: 'Search homes', onPress: () => nav.select('search')}} />}
        <SectionTitle>{`Visited (${past.length})`}</SectionTitle>
        {past.length ? past.map(row) : <Txt c="onSurfaceVariant">No past visits.</Txt>}
      </ScreenScroll>
      <Toast text={u ? `Cancelled the tour of ${listingOf(u.tour.listingId)?.title}` : null} onUndo={blocked ? undefined : undo} onDismiss={() => set({tourUndo: null})} />
    </View>
  );
}

const iso = (day: number, start: number) => new Date(Date.UTC(2026, 5, 15 + day, 0, 0) + start * 60000).toISOString();
const SLOTS = Array.from({length: 16}, (_, i) => 9 * 60 + i * 30);

export function TourBook({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<HomesState, HomesState>();
  const l = listingOf(String(route.params?.id));
  const [day, setDay] = React.useState('1');
  const [slot, setSlot] = React.useState('');
  const [guests, setGuests] = React.useState(1);
  if (!l) return <EmptyState variant="error" headline="Home not found" action={{label: 'Go back', onPress: nav.back}} />;
  const d = Number(day);
  const slots = SLOTS.map((m) => ({start: iso(d, m), available: !homes.tourConflict(s.tours, {day: d, start: m, minutes: 30})}));
  const picked = SLOTS.find((m) => iso(d, m) === slot);
  const book = () => {
    if (picked === undefined || homes.tourConflict(s.tours, {day: d, start: picked, minutes: 30})) return;
    set((st: HomesState) => ({tours: [...st.tours, {id: `tour${st.seq.tour + 1}`, listingId: l.id, day: d, start: picked, minutes: 30, rating: 0}], seq: {...st.seq, tour: st.seq.tour + 1}}));
    nav.back();
    nav.select('tours');
  };
  return (
    <ScreenScroll maxWidth={600}>
      <Txt c="onSurfaceVariant">{`Tour of ${l.title}, 30 minutes. Times you already booked are disabled.`}</Txt>
      <Select label="Day" value={day} options={[1, 2, 3, 4, 5, 6, 7].map((n) => ({label: dayLabel(n), value: String(n)}))} onChange={(v) => { setDay(v); setSlot(''); }} />
      <TimeSlotPicker slots={slots} selected={slot} timeZone="UTC" locale="en-GB" onSelect={setSlot} />
      <NumberStepper label="People joining" min={1} max={6} value={guests} onChange={setGuests} />
      <Button variant="filled" size="m" disabled={picked === undefined} onPress={book}>{picked !== undefined ? `Book ${homes.formatMinutes(picked)}` : 'Book tour'}</Button>
    </ScreenScroll>
  );
}

export function Apply({route}: {route: Route}) {
  const nav = useAppNav();
  const [, set] = useAppState<HomesState, HomesState>();
  const l = listingOf(String(route.params?.id));
  const [income, setIncome] = React.useState('');
  const [doc, setDoc] = React.useState('');
  const [signed, setSigned] = React.useState(false);
  const [tried, setTried] = React.useState(false);
  if (!l) return <EmptyState variant="error" headline="Home not found" action={{label: 'Go back', onPress: nav.back}} />;
  const inc = homes.parseDollars(income);
  const errs = {income: Number.isNaN(inc) ? 'Enter your yearly income, for example 85,000' : '', doc: doc ? '' : 'Attach a proof of income', sig: signed ? '' : 'Sign to continue'};
  const submit = () => {
    setTried(true);
    if (Object.values(errs).some(Boolean)) return;
    set((st: HomesState) => ({applied: {...st.applied, [l.id]: true}}));
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={600}>
      <Txt c="onSurfaceVariant">{`Application for ${l.title}. Demo only: files and signatures stay on this screen.`}</Txt>
      <TextField variant="outlined" label="Yearly income" prefix="$" value={income} keyboardType="decimal-pad" required error={tried && !!errs.income} errorText={errs.income} onChangeText={setIncome} />
      <FileUpload label="Proof of income" accept="PDF" files={doc ? [{key: 'd', name: doc, size: 84000, status: 'done'}] : []} onPick={() => setDoc('income-statement.pdf')} onRemove={() => setDoc('')} />
      {tried && errs.doc ? <Txt c="error">{errs.doc}</Txt> : null}
      <SignaturePad label="Applicant signature" height={140} onChange={(p) => setSigned(!!p)} />
      {tried && errs.sig ? <Txt c="error">{errs.sig}</Txt> : null}
      <Button variant="filled" size="m" onPress={submit}>Submit application</Button>
    </ScreenScroll>
  );
}

export function Mortgage() {
  const [s, set] = useAppState<HomesState, HomesState>();
  const m = s.mort;
  const price = homes.parseDollars(m.price);
  const bad = Number.isNaN(price);
  const loan = bad ? 0 : homes.loanAmount(price, m.down);
  const a = bad ? null : homes.amortize(loan, m.rate, m.years);
  const years = Array.from({length: m.years + 1}, (_, y) => y);
  return (
    <ScreenScroll maxWidth={720}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo estimate. Not an offer of credit.</Txt>
      <Select label="Start from a home" value="" placeholder="Choose a home" options={listings.map((l) => ({label: `${l.title}, ${homes.formatMoney(l.price)}`, value: l.id}))} onChange={(v) => { const l = listingOf(v); if (l) set({mort: {...m, price: String(l.price / 100)}}); }} />
      <TextField variant="outlined" label="Home price" prefix="$" value={m.price} keyboardType="decimal-pad" error={bad} errorText="Enter a price above zero, up to 1,000,000,000" onChangeText={(t) => set({mort: {...m, price: t}})} />
      <Txt t="labelLarge">{`Down payment: ${m.down}%${bad ? '' : ` (${homes.formatMoney(homes.downPayment(price, m.down))})`}`}</Txt>
      <Slider min={0} max={100} step={1} value={m.down} onValueChange={(v) => set({mort: {...m, down: v}})} />
      <Txt t="labelLarge">{`Interest rate: ${m.rate}%`}</Txt>
      <Slider min={0} max={12} step={0.125} value={m.rate} onValueChange={(v) => set({mort: {...m, rate: v}})} />
      <SegmentedButton segments={[15, 20, 30].map((y) => ({key: String(y), label: `${y} years`}))} selected={[String(m.years)]} onChange={(k) => k[0] && set({mort: {...m, years: Number(k[0])}})} />
      {a ? (
        <>
          <Grid minItem={150}>
            <Stat label="Monthly payment" value={homes.formatMoney(a.payment)} hint="Principal and interest" />
            <Stat label="Loan amount" value={homes.formatMoney(loan)} />
            <Stat label="Total interest" value={homes.formatMoney(a.totalInterest)} hint={`${homes.formatMoney(a.totalPaid)} paid in total`} />
          </Grid>
          {loan === 0 ? <Banner tone="info" title="No loan needed">A 100% down payment leaves nothing to borrow.</Banner> : (
            <>
              <SectionTitle>Where the money goes</SectionTitle>
              <View style={{alignItems: 'center'}}><DonutChart size={200} slices={[{label: 'Principal', value: loan}, {label: 'Interest', value: Math.max(a.totalInterest, 0)}]} centerLabel="Total" centerValue={homes.formatMoney(a.totalPaid)} /></View>
              <SectionTitle>Balance over time (thousands of dollars)</SectionTitle>
              <LineChart title="Remaining balance" height={200} labels={years.map((y) => String(y))} series={[{label: 'Balance', data: years.map((y) => Math.round((homes.balanceAfter(loan, m.rate, m.years, y * 12) ?? 0) / 100000))}]} />
            </>
          )}
        </>
      ) : <Banner tone="error" title="Check the inputs">Enter a valid home price to see the payment.</Banner>}
    </ScreenScroll>
  );
}
