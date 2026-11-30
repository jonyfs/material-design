import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Dialog} from '../../../components/collections/Dialog';
import {Timeline} from '../../../components/collections/Timeline';
import {Tooltip} from '../../../components/collections/Tooltip';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {MaskedField} from '../../../components/forms/MaskedField';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {MaterialShape} from '../../../components/expressive/MaterialShape';
import {ScreenScroll, SectionTitle, Grid, useAppNav, useAppState} from '../../_shared';
import {Txt, Row, Stat, Toast, ProgressRing} from '../kit';
import {travel, destOf, usd, cur, total, SLOT_TIMES, RATE_USD_EUR, RATE_EUR_USD, type TravelState, type Booking} from '../data';

export function Itinerary() {
  const nav = useAppNav();
  const [s, set] = useAppState<TravelState, TravelState>();
  const trip = s.trips.find((t) => t.id === s.itTrip) ?? s.trips[0];
  const [day, setDay] = React.useState('1');
  const [time, setTime] = React.useState(String(9 * 60));
  const [title, setTitle] = React.useState('');
  const [err, setErr] = React.useState('');
  if (!trip) return <EmptyState variant="empty" headline="No trips yet" body="Plan a trip first." action={{label: 'Explore places', onPress: () => nav.select('explore')}} />;
  const days = travel.nights(trip.start, trip.end) + 1;
  const acts = s.activities.filter((a) => a.tripId === trip.id).sort((a, b) => a.day - b.day || a.time - b.time);
  const add = () => {
    if (title.trim().length < 2) return setErr('Describe the activity');
    set((st: TravelState) => ({activities: [...st.activities, {id: `a${st.seq.act + 1}`, tripId: trip.id, day: Number(day), time: Number(time), title: title.trim()}], seq: {...st.seq, act: st.seq.act + 1}}));
    setTitle(''); setErr('');
  };
  const remove = (id: string) => set((st: TravelState) => {
    const index = st.activities.findIndex((a) => a.id === id);
    return index < 0 ? {} : {activities: st.activities.filter((a) => a.id !== id), seq: {...st.seq, undo: st.seq.undo + 1}, actUndo: {act: st.activities[index], index, n: st.seq.undo + 1}};
  });
  const undo = () => set((st: TravelState) => {
    const k = st.actUndo;
    if (!k || st.activities.some((a) => a.id === k.act.id)) return {actUndo: null};
    const list = [...st.activities];
    list.splice(Math.min(k.index, list.length), 0, k.act);
    return {activities: list, actUndo: null};
  });
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={720}>
        <Select label="Trip" value={trip.id} options={s.trips.map((t) => ({label: t.name, value: t.id}))} onChange={(v) => { set({itTrip: v}); setDay('1'); }} />
        <SectionTitle>{`Plan: ${travel.plural(days, 'day')}`}</SectionTitle>
        {acts.length === 0 ? <EmptyState compact variant="empty" headline="Nothing planned" body="Add the first activity below." /> : (
          <>
            <Timeline events={acts.map((a) => ({key: a.id, title: a.title, time: `Day ${a.day}, ${travel.formatMinutes(a.time)}`, status: 'upcoming' as const}))} />
            <View style={{gap: 4}}>{acts.map((a) => <Row key={a.id}><Button variant="text" size="m" icon={<Icon name="delete" />} onPress={() => remove(a.id)}>{`Remove ${travel.formatMinutes(a.time)} ${a.title}`}</Button></Row>)}</View>
          </>
        )}
        <Card variant="outlined" style={{padding: 16, gap: 12}}>
          <Txt t="titleMedium" role="header">Add an activity</Txt>
          <Select label="Day" value={day} options={Array.from({length: days}, (_, i) => ({label: `Day ${i + 1}`, value: String(i + 1)}))} onChange={setDay} />
          <Select label="Time" value={time} options={SLOT_TIMES.map((m) => ({label: travel.formatMinutes(m), value: String(m)}))} onChange={setTime} />
          <TextField variant="outlined" label="Activity" value={title} error={!!err} errorText={err} onChangeText={(t) => { setTitle(t); setErr(''); }} onSubmitEditing={add} />
          <Row><Button variant="filled" size="m" onPress={add}>Add activity</Button></Row>
        </Card>
      </ScreenScroll>
      <Toast text={s.actUndo ? `Removed ${s.actUndo.act.title}` : null} onUndo={undo} onDismiss={() => set({actUndo: null})} />
    </View>
  );
}

export function Bookings() {
  const [s, set] = useAppState<TravelState, TravelState>();
  const [target, setTarget] = React.useState<string | null>(null);
  const live = s.bookings.filter((b) => b.status === 'confirmed');
  const ready = s.bookings.length ? live.length / s.bookings.length : 0;
  const b = s.bookings.find((x) => x.id === target) ?? null;
  const pct = b ? travel.cancelPct(b.inDays) : 0;
  const parts = b ? travel.refundParts(b.parts, pct) : [];
  const refund = parts.reduce((a, c) => a + c, 0);
  const cancel = () => {
    if (!b || b.status !== 'confirmed') return;
    set((st: TravelState) => ({
      bookings: st.bookings.map((x) => (x.id === b.id ? {...x, status: 'cancelled' as const, refunded: refund} : x)),
      wallet: {...st.wallet, USD: st.wallet.USD + refund}, tx: refund ? [{id: `x${st.seq.tx + 1}`, label: `Refund: ${b.title}`, cents: refund, cur: 'USD' as const}, ...st.tx] : st.tx,
      seq: {...st.seq, tx: refund ? st.seq.tx + 1 : st.seq.tx, undo: st.seq.undo + 1}, cancelUndo: {bookingId: b.id, refund, n: st.seq.undo + 1},
    }));
    setTarget(null);
  };
  const u = s.cancelUndo;
  const ub = u ? s.bookings.find((x) => x.id === u.bookingId) : null;
  const canUndo = !!u && !!ub && ub.status === 'cancelled' && s.wallet.USD >= u.refund;
  const undo = () => set((st: TravelState) => {
    const k = st.cancelUndo;
    const cb = st.bookings.find((x) => x.id === k?.bookingId);
    // Reversing must not create money or a negative balance: it only runs if the refund is still in the wallet.
    if (!k || !cb || cb.status !== 'cancelled' || st.wallet.USD < k.refund) return {cancelUndo: null};
    return {bookings: st.bookings.map((x) => (x.id === cb.id ? {...x, status: 'confirmed' as const, refunded: 0} : x)), wallet: {...st.wallet, USD: st.wallet.USD - k.refund},
      tx: k.refund ? [{id: `x${st.seq.tx + 1}`, label: `Refund reversed: ${cb.title}`, cents: -k.refund, cur: 'USD' as const}, ...st.tx] : st.tx, seq: {...st.seq, tx: k.refund ? st.seq.tx + 1 : st.seq.tx}, cancelUndo: null};
  });
  const row = (x: Booking) => (
    <Card key={x.id} variant="outlined" style={{padding: 16, gap: 4}}>
      <Txt t="titleMedium">{x.title}</Txt>
      <Txt c="onSurfaceVariant">{`${x.kind} · ${destOf(s.trips.find((t) => t.id === x.tripId)?.destId ?? '')?.name ?? ''} · ${x.inDays === 0 ? 'today' : `in ${travel.plural(x.inDays, 'day')}`}`}</Txt>
      <Txt>{x.status === 'cancelled' ? `Cancelled, refunded ${usd(x.refunded)}` : `Paid ${usd(total(x))}`}</Txt>
      {x.status === 'confirmed' ? <Row><Button variant="text" size="m" onPress={() => setTarget(x.id)}>{`Cancel ${x.title}`}</Button></Row> : null}
    </Card>
  );
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={720}>
        <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented bookings and prices.</Txt>
        <Row gap={16}>
          <ProgressRing value={ready} label="Bookings confirmed" />
          <View style={{flex: 1, minWidth: 160}}>
            <Txt t="titleMedium">{`${live.length} of ${s.bookings.length} bookings confirmed`}</Txt>
            <Txt c="onSurfaceVariant">{`${travel.points(live.reduce((a, c) => a + total(c), 0))} points earned on confirmed bookings`}</Txt>
          </View>
        </Row>
        <Row gap={4}>
          <Txt c="onSurfaceVariant">Cancellation policy</Txt>
          <IconButton icon={<Icon name="info" />} accessibilityLabel="Show cancellation policy" onPress={() => set({tip: !s.tip})} />
        </Row>
        <Tooltip open={s.tip} variant="rich" subhead="Cancellation policy" onDismiss={() => set({tip: false})} actions={[{label: 'Got it', onPress: () => set({tip: false})}]}>
          7 or more days before check-in: full refund. 3 to 6 days: half. Under 3 days: no refund.
        </Tooltip>
        {s.bookings.length === 0 ? <EmptyState compact variant="empty" headline="No bookings" /> : s.bookings.map(row)}
        <View style={{height: 72}} />
      </ScreenScroll>
      <Toast text={u ? (ub?.status === 'cancelled' ? `Cancelled ${ub.title}` : 'That booking changed, nothing to undo') : null}
        onUndo={canUndo ? undo : undefined} onDismiss={() => set({cancelUndo: null})} />
      <Dialog open={!!b} headline="Cancel this booking?" onDismiss={() => setTarget(null)}
        actions={<><Button variant="text" size="m" onPress={() => setTarget(null)}>Keep booking</Button><Button variant="filled" size="m" onPress={cancel}>Cancel booking</Button></>}>
        {b ? `${b.title} is ${b.inDays === 0 ? 'today' : `in ${travel.plural(b.inDays, 'day')}`}, so ${pct}% is refunded: ${usd(refund)} of ${usd(total(b))} goes back to your wallet.` : ''}
      </Dialog>
    </View>
  );
}

type Cur = 'USD' | 'EUR';
export function Wallet() {
  const [s, set] = useAppState<TravelState, TravelState>();
  const [dir, setDir] = React.useState<Cur>('USD');
  const [amount, setAmount] = React.useState('');
  const [card, setCard] = React.useState({raw: '', ok: false});
  const [cardTried, setCardTried] = React.useState(false);
  const to: Cur = dir === 'USD' ? 'EUR' : 'USD';
  const cents = travel.parseAmount(amount);
  const bad = amount !== '' && Number.isNaN(cents);
  const short = !Number.isNaN(cents) && cents > s.wallet[dir];
  const got = Number.isNaN(cents) ? 0 : (travel.convert(cents, dir === 'USD' ? RATE_USD_EUR : RATE_EUR_USD) as number);
  const doConvert = () => {
    if (Number.isNaN(cents) || short) return;
    set((st: TravelState) => st.wallet[dir] < cents ? {} : ({
      wallet: {...st.wallet, [dir]: st.wallet[dir] - cents, [to]: st.wallet[to] + got},
      tx: [{id: `x${st.seq.tx + 1}`, label: `Converted ${cur(cents, dir)} to ${cur(got, to)}`, cents: -cents, cur: dir}, ...st.tx], seq: {...st.seq, tx: st.seq.tx + 1, undo: st.seq.undo + 1},
      convertUndo: {from: dir, to, paid: cents, got, n: st.seq.undo + 1},
    }));
    setAmount('');
  };
  const u = s.convertUndo;
  const undo = () => set((st: TravelState) => {
    const k = st.convertUndo;
    if (!k || st.wallet[k.to] < k.got) return {convertUndo: null};
    return {wallet: {...st.wallet, [k.to]: st.wallet[k.to] - k.got, [k.from]: st.wallet[k.from] + k.paid}, tx: [{id: `x${st.seq.tx + 1}`, label: 'Conversion reversed', cents: k.paid, cur: k.from}, ...st.tx], seq: {...st.seq, tx: st.seq.tx + 1}, convertUndo: null};
  });
  const addCard = () => {
    setCardTried(true);
    if (!card.ok) return;
    const last4 = card.raw.slice(-4);
    set((st: TravelState) => (st.cards.includes(last4) ? {} : {cards: [...st.cards, last4]}));
    setCard({raw: '', ok: false}); setCardTried(false);
  };
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={720}>
        <Txt t="labelSmall" c="onSurfaceVariant">Demo data: no real money or cards.</Txt>
        <Grid minItem={150}>
          <Stat label="US dollars" value={cur(s.wallet.USD, 'USD')} />
          <Stat label="Euros" value={cur(s.wallet.EUR, 'EUR')} />
        </Grid>
        <Card variant="outlined" style={{padding: 16, gap: 12}}>
          <Row gap={12}><View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><MaterialShape size={40} /></View><Txt t="titleMedium" role="header">Convert currency</Txt></Row>
          <SegmentedButton segments={[{key: 'USD', label: 'Dollars to euros'}, {key: 'EUR', label: 'Euros to dollars'}]} selected={[dir]} onChange={(k) => k[0] && setDir(k[0] as Cur)} />
          <TextField variant="outlined" label={`Amount in ${dir === 'USD' ? 'dollars' : 'euros'}`} value={amount} keyboardType="decimal-pad" error={bad || short}
            errorText={bad ? 'Enter an amount above zero with at most two decimals' : short ? `You only have ${cur(s.wallet[dir], dir)}` : undefined} onChangeText={setAmount} />
          <Txt c="onSurfaceVariant">{got ? `You get ${cur(got, to)}` : 'Enter an amount to see the result.'}</Txt>
          <Row><Button variant="filled" size="m" disabled={Number.isNaN(cents) || short} onPress={doConvert}>Convert</Button></Row>
        </Card>
        <SectionTitle>Cards</SectionTitle>
        <Card variant="outlined"><List>{s.cards.map((c) => <ListItem key={c} headline={`Card ending ${c}`} supporting="Demo card" leading={<Icon name="credit_card" />} />)}</List></Card>
        <MaskedField format="card" label="Add a card" value={card.raw} showExample onChangeText={(raw) => setCard((c) => ({...c, raw}))} onValidChange={(ok) => setCard((c) => ({...c, ok}))} supporting={cardTried && !card.ok ? 'Enter a valid card number' : undefined} />
        <Row><Button variant="tonal" size="m" onPress={addCard}>Add card</Button></Row>
        <SectionTitle>Recent activity</SectionTitle>
        <Card variant="outlined"><List>{s.tx.slice(0, 8).map((x) => <ListItem key={x.id} headline={x.label} trailing={<Txt t="labelLarge" c={x.cents < 0 ? 'onSurface' : 'primary'}>{cur(x.cents, x.cur)}</Txt>} />)}</List></Card>
        {s.wallet.USD < 20000 ? <Banner tone="warning" title="Low balance">Convert euros or top up before booking.</Banner> : null}
        <View style={{height: 72}} />
      </ScreenScroll>
      <Toast text={u ? `Converted ${cur(u.paid, u.from)} to ${cur(u.got, u.to)}` : null} onUndo={undo} onDismiss={() => set({convertUndo: null})} />
    </View>
  );
}
