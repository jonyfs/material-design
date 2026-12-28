import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {Icon} from '../../../../../components/core/Icon';
import {Banner} from '../../../../../components/collections/Banner';
import {Chip} from '../../../../../components/collections/Chip';
import {Snackbar} from '../../../../../components/collections/Snackbar';
import {Countdown} from '../../../../../components/collections/Countdown';
import {LoadingIndicator} from '../../../../../components/expressive/LoadingIndicator';
import {MaterialShape} from '../../../../../components/expressive/MaterialShape';
import {Switch} from '../../../../../components/forms/Switch';
import {ServiceSelect} from '../../../../../components/forms/ServiceSelect';
import {StaffPicker} from '../../../../../components/forms/StaffPicker';
import {TimeSlotPicker} from '../../../../../components/forms/TimeSlotPicker';
import {WeekStrip} from '../../../../../components/forms/WeekStrip';
import {Stepper} from '../../../../../components/navigation/Stepper';
import {Divider} from '../../../../../components/core/Divider';
import {ScrollView} from '../../../../../rn';
import {Deco, useAppNav, useAppState, countLabel} from '../../../../_shared';
import {focusNode} from '../../../../_shared/focus';
import {model, ui} from '../../../features/engine/engine';
import {money, timeOf, weekdayOf, dateOf, dayOf, personName, duration} from '../../../features/ui/fmt';
import {useSuite, useGap} from '../../../features/suite/suite';
import {Tonal, Num, Block} from '../../../features/ui/ui';
import {useIdentity} from '../../../tenants/theme';
import {DayRibbon} from './DayRibbon';
import {useToast, undoToast, initialBook, type ClientState, type BookState, type SessionBooking} from '../state';
import {holdsOf, minuteOf} from '../visits/visitList';
import bookModel from './bookModel';

const STEPS = [{label: 'Service'}, {label: 'Barber'}, {label: 'Time'}, {label: 'Review'}];
const HOLD_MS = 5 * 60000;

/** The booking wizard: service, barber, time (Day Ribbon plus an accessible time list), review. One screen, one heading per step. */
export function Book() {
  const {colors, typescale, shape} = useTheme();
  const s = useSuite();
  const id = useIdentity();
  const nav = useAppNav();
  const gap = useGap();
  const [st, set, store] = useAppState<ClientState>();
  const b = st.book;
  const {toast, clear} = useToast('book');
  const heading = React.useRef<React.ComponentRef<typeof Text>>(null);
  const [weekOffset, setWeekOffset] = React.useState(0);
  const patch = (p: Partial<BookState>) => set({book: {...store.getState().book, ...p}});

  React.useEffect(() => { if (b.phase === 'edit') focusNode(heading.current); }, [b.step, b.phase]);

  const services = React.useMemo(() => s.ds.services.filter((x) => x.active), [s.ds]);
  const selected = services.filter((x) => b.serviceIds.includes(x.id));
  const durationMin = selected.reduce((a, x) => a + x.durationMin, 0);
  const needsBasin = selected.some((x) => x.needsBasin);
  const barberIds = b.barberId ? [b.barberId] : s.barbers.map((x) => x.id);
  const holds = holdsOf(st.mine, st.cancelled, st.rivals);
  const days = React.useMemo(() => model.dayRange(model.addDays(s.startDay, weekOffset * 7), model.addDays(s.startDay, weekOffset * 7 + 6)), [s.startDay, weekOffset]);
  const perDay = React.useMemo(() => new Map(days.map((d) => [d, durationMin ? ui.slotsFor(s.ds, {membershipIds: barberIds, durationMin, dayKey: d, nowMs: s.nowMs, holds, needsBasin}) : []])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [days, durationMin, barberIds.join(','), s.ds, s.nowMs, holds.length, needsBasin]);
  const day = b.day && days.includes(b.day) ? b.day : days.find((d) => (perDay.get(d)?.length ?? 0) > 0) ?? days[0];
  const slots = perDay.get(day) ?? [];
  const picked = b.slot;
  const slot = picked ? slots.find((x) => x.startMs === picked.startMs && x.membershipId === picked.membershipId) ?? null : null;
  const ribbonBarber = slot?.membershipId ?? b.barberId ?? slots[0]?.membershipId ?? s.barbers[0].id;
  const ribbon = React.useMemo(() => ui.ribbon(s.ds, ribbonBarber, day, {holds}), [s.ds, ribbonBarber, day, holds]);
  const quote = React.useMemo(() => (slot && selected.length ? ui.quote(s.ds, {serviceIds: selected.map((x) => x.id), membershipId: slot.membershipId, customerId: s.client.customer.id, startMs: slot.startMs, nowMs: s.nowMs}) : null),
    [slot, selected, s.ds, s.client.customer.id, s.nowMs]);
  const barberName = (mid: string) => personName(s.ds, s.barbers.find((x) => x.id === mid)?.personId ?? '');
  const fmt = (c: number) => money(c, s.currency);
  const policy = ui.policyAt(s.ds, quote?.policyVersion ?? 1);

  const go = (step: number) => patch({step, message: null, waitlistEntryId: null, holdEndsAt: step === 3 ? Date.now() + HOLD_MS : null});
  const canNext = b.step === 0 ? selected.length > 0 : b.step === 1 ? true : b.step === 2 ? !!slot : false;

  const gate = React.useRef(ui.singleFlight());
  // Placing a booking: `release` is called when the check has run, or at once if anything throws before it is scheduled.
  const place = (release: () => void) => {
    if (!slot || !quote) { release(); return; }
    const cand = {membershipId: slot.membershipId, chairId: slot.chairId, basinId: slot.basinId, startMs: slot.startMs, endMs: slot.startMs + durationMin * 60000};
    const booking: SessionBooking = {id: `s${st.seq + 1}`, membershipId: cand.membershipId, chairId: slot.chairId, startMs: cand.startMs, endMs: cand.endMs, status: 'confirmed', totalCents: quote.totalCents, depositCents: quote.depositCents,
      policyVersion: quote.policyVersion, customerId: s.client.customer.id, items: quote.items, pending: true, discountReason: quote.items.find((i) => i.source !== 'list' && i.source !== 'barber')?.reason ?? null};
    const strikes = s.contested && !st.rivalUsed;
    // Optimistic: the visit appears at once; the check below confirms or rolls it back.
    set({mine: [...st.mine, booking], seq: st.seq + 1, rivals: strikes ? [...st.rivals, ui.holdOf(cand)] : st.rivals, rivalUsed: st.rivalUsed || strikes, book: {...b, phase: 'confirming', bookingId: booking.id, message: null, waitlistEntryId: null, holdEndsAt: null}});
    setTimeout(() => {
      release();
      const cur = store.getState();
      const others = cur.mine.filter((x) => x.id !== booking.id);
      const check = ui.confirmCheck(s.ds, cand, {holds: holdsOf(others, cur.cancelled, cur.rivals)});
      if (check.ok) {
        store.setState({mine: cur.mine.map((x) => (x.id === booking.id ? {...x, pending: false} : x)), book: {...cur.book, phase: 'done'},
          toast: {screen: 'book', msg: `Booked ${weekdayOf(cand.startMs, s.tz)} at ${timeOf(cand.startMs, s.tz)} with ${barberName(cand.membershipId)}.`, undo: {kind: 'book', id: booking.id}}});
      } else {
        store.setState({mine: others, book: {...cur.book, phase: 'taken', bookingId: null, waitlistEntryId: null, message: 'Someone else booked it while you were deciding. Pick another time or join the waitlist.'}});
      }
    }, 450);
  };
  // One press only: the phase is read from the store (not the render) and the gate covers a second press before the re-render.
  const confirm = () => { if (store.getState().book.phase === 'edit') gate.current.run(place); };

  const joinWaitlist = () => {
    // The wanted time is the one the client picked, even though it is no longer free (that is why they are here).
    const want = b.slot;
    if (!want) return;
    const mid = b.anyBarber ? null : want.membershipId;
    const position = ui.queuePosition(s.ds, {membershipId: want.membershipId, startMs: want.startMs, endMs: want.startMs + durationMin * 60000, createdAtMs: s.nowMs});
    const id = `w${st.seq + 1}`;
    set({waitlist: [...st.waitlist, {id, serviceIds: b.serviceIds, membershipId: mid, fromDay: model.localDayKey(s.tz, want.startMs), toDay: model.addDays(model.localDayKey(s.tz, want.startMs), 3), createdAtMs: s.nowMs, position}], seq: st.seq + 1, tab: 'waitlist',
      book: {...b, waitlistEntryId: id},
      toast: {screen: 'book', msg: `On the waitlist, number ${position}.`}});
  };

  const onList = bookModel.isOnList(b, st.waitlist);
  const entry = onList ? st.waitlist.find((w) => w.id === b.waitlistEntryId) : undefined;
  const reset = () => set({book: {...initialBook, serviceIds: b.serviceIds}});
  const stepTitle = ['Pick your services', 'Pick your barber', 'Pick a time', 'Review and confirm'][b.step];
  const Title = (
    <Text ref={heading} accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{stepTitle}</Text>
  );

  if (b.phase === 'confirming' || b.phase === 'done') {
    const mine = st.mine.find((x) => x.id === b.bookingId);
    return (
      <View style={{flex: 1}}>
        <ScrollView contentContainerStyle={{padding: 16, gap, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
          <Tonal level="surfaceContainer" style={{alignItems: 'center', gap: 12, padding: 24, borderRadius: shape.extraLarge}}>
            {b.phase === 'confirming' ? <LoadingIndicator contained size={48} /> : (
              <View style={{width: 96, height: 96, alignItems: 'center', justifyContent: 'center'}}>
                <Deco><MaterialShape name={id.shapes[0]} size={96} color={colors.primary} /></Deco>
                <View style={{position: 'absolute'}}><Deco><Icon name="check" size={40} color={colors.onPrimary} /></Deco></View>
              </View>
            )}
            <Text ref={heading} accessibilityRole="header" accessibilityLiveRegion="polite" style={[typescale.headlineSmall, {color: colors.onSurface, textAlign: 'center'}]}>{b.phase === 'confirming' ? 'Confirming your visit' : 'You are booked'}</Text>
            {mine ? <Num style={[typescale.titleMedium, {color: colors.onSurface, textAlign: 'center'}]}>{`${weekdayOf(mine.startMs, s.tz)}, ${dateOf(mine.startMs, s.tz)} at ${timeOf(mine.startMs, s.tz)}`}</Num> : null}
            {mine ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, textAlign: 'center'}]}>{`With ${barberName(mine.membershipId)}. Free cancellation until ${weekdayOf(mine.startMs - policy.freeCancelHours * 3600000, s.tz)} ${timeOf(mine.startMs - policy.freeCancelHours * 3600000, s.tz)}.`}</Text> : null}
            {b.phase === 'done' && mine ? (
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center'}}>
                <Button variant="filled" size="m" onPress={() => nav.push({screen: 'visit', params: {id: mine.id}, title: 'Your visit'})}>View visit</Button>
                <Button variant="tonal" size="m" onPress={reset}>Book another</Button>
              </View>
            ) : null}
          </Tonal>
        </ScrollView>
        <View style={{paddingHorizontal: 16, paddingBottom: 8}}>
          <Snackbar inline open={!!toast} action={toast?.undo ? {label: 'Undo', onPress: () => undoToast(st, set)} : undefined} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
        </View>
      </View>
    );
  }

  return (
    <View style={{flex: 1}}>
      <ScrollView contentContainerStyle={{padding: 16, gap, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
        <Stepper steps={STEPS} active={b.step} onStepPress={(i) => { if (i < b.step) go(i); }} />
        {Title}
        {b.phase === 'taken' ? (
          <View style={{gap: 12}}>
            {entry ? (
              <Banner tone="success" title="You are on the waitlist">{`You are number ${entry.position} in line${entry.membershipId ? ` for ${barberName(entry.membershipId)}` : ' for any barber'}. We will offer you a time when one opens up.`}</Banner>
            ) : (
              <Banner tone="error" title="That time was just taken">{b.message ?? ''}</Banner>
            )}
            {onList ? <Button variant="filled" size="m" icon={<Icon name="event" />} onPress={() => nav.select('visits')}>See my waitlist</Button> : (
            <Block title="Join the waitlist">
              <Tonal style={{gap: 12}}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                  <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>Any barber can take me</Text>
                  <Switch value={b.anyBarber} onValueChange={(v) => patch({anyBarber: v})} accessibilityLabel="Any barber can take me" />
                </View>
                <Button variant="filled" size="m" icon={<Icon name="hourglass_top" />} onPress={joinWaitlist}>Join the waitlist</Button>
              </Tonal>
            </Block>)}
            <Button variant="tonal" size="m" onPress={() => patch({phase: 'edit', step: 2, slot: null, message: null, waitlistEntryId: null})}>Pick another time</Button>
          </View>
        ) : null}
        {b.phase === 'edit' && b.step === 0 ? (
          <ServiceSelect locale="en-US" currency={s.currency} multiple showTotal selected={b.serviceIds} onChange={(ids) => patch({serviceIds: ids, slot: null})}
            services={services.map((x) => ({id: x.id, name: x.name, minutes: x.durationMin, price: x.priceCents / 100}))} />
        ) : null}
        {b.phase === 'edit' && b.step === 1 ? (
          <StaffPicker selected={b.barberId} lastStaffId={s.client.favourite?.id} onSelect={(v) => patch({barberId: v, slot: null})}
            staff={s.barbers.map((x) => ({id: x.id, name: personName(s.ds, x.personId), role: x.roles.includes('owner') ? 'Owner' : 'Barber'}))} />
        ) : null}
        {b.phase === 'edit' && b.step === 2 ? (
          <View style={{gap}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Button variant="text" size="m" disabled={weekOffset === 0} onPress={() => setWeekOffset(weekOffset - 1)}>Earlier week</Button>
              <View style={{flex: 1}} />
              <Button variant="text" size="m" disabled={weekOffset >= 5} onPress={() => setWeekOffset(weekOffset + 1)}>Later week</Button>
            </View>
            <WeekStrip locale="en-US" selected={day} onSelect={(d) => patch({day: d, slot: null})}
              days={days.map((d) => {
                const n = perDay.get(d)?.length ?? 0;
                return {date: d, availability: ui.nextOpenDay(s.ds, d, 0) !== d ? 'closed' : n === 0 ? 'full' : n < 6 ? 'few' : 'open'};
              })} />
            <Text accessibilityLiveRegion="polite" style={[typescale.bodyMedium, {color: colors.onSurface}]}>
              {slots.length ? `${countLabel(slots.length, 'free time')} on ${dayOf(model.zonedToUtc(s.tz, day, 12 * 60), s.tz)}${b.barberId ? '' : ', across all barbers'}.` : `No free times on ${dayOf(model.zonedToUtc(s.tz, day, 12 * 60), s.tz)}. Pick another day.`}
            </Text>
            {slots.length ? (
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
                <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>Next free</Text>
                {slots.slice(0, 3).map((x) => (
                  <Chip key={x.startMs} variant="suggestion" label={timeOf(x.startMs, s.tz)} selected={slot?.startMs === x.startMs} onPress={() => patch({slot: {membershipId: x.membershipId, startMs: x.startMs}})} />
                ))}
              </View>
            ) : null}
            {slots.length ? (
              <DayRibbon ribbon={ribbon} durationMin={durationMin} selected={slot ? minuteOf(s.tz, slot.startMs) : null} label={`Chair time with ${barberName(ribbonBarber)}`}
                onSelect={(startMin) => { const hit = slots.find((x) => x.startMin === startMin && x.membershipId === ribbonBarber) ?? slots.find((x) => x.startMin === startMin); if (hit) patch({slot: {membershipId: hit.membershipId, startMs: hit.startMs}}); }} />
            ) : null}
            {slots.length && !slot ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Choose a time below, or press the Next free chips.</Text> : null}
            <TimeSlotPicker locale="en-US" timeZone={s.tz} selected={slot ? new Date(slot.startMs).toISOString() : undefined}
              slots={slots.map((x) => ({start: new Date(x.startMs).toISOString(), available: true}))} onSelect={(iso) => { const hit = slots.find((x) => new Date(x.startMs).toISOString() === iso); if (hit) patch({slot: {membershipId: hit.membershipId, startMs: hit.startMs}}); }} />
          </View>
        ) : null}
        {b.phase === 'edit' && b.step === 3 && slot && quote ? (
          <View style={{gap}}>
            <Tonal style={{gap: 4}}>
              {quote.items.map((i) => (
                <View key={i.serviceId} style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, minHeight: 32, alignItems: 'center'}}>
                  <Text style={[typescale.bodyMedium, {color: colors.onSurface, flexShrink: 1}]}>{i.name}</Text>
                  <Num style={[typescale.bodyMedium, {color: colors.onSurface}]}>{fmt(i.priceCents)}</Num>
                </View>
              ))}
              <Divider />
              <View style={{flexDirection: 'row', justifyContent: 'space-between', minHeight: 40, alignItems: 'center'}}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Total</Text>
                <Num style={[typescale.titleLarge, {color: colors.onSurface}]}>{fmt(quote.totalCents)}</Num>
              </View>
              <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${duration(quote.durationMin)} with ${barberName(slot.membershipId)}, ${weekdayOf(slot.startMs, s.tz)} ${dateOf(slot.startMs, s.tz)} at ${timeOf(slot.startMs, s.tz)}.`}</Text>
            </Tonal>
            {quote.items.some((i) => i.priceCents !== i.listCents) ? <Banner tone="info" title="Price adjusted">{quote.items.filter((i) => i.priceCents !== i.listCents).map((i) => `${i.name}: ${i.source === 'club' ? 'covered by your club' : i.reason}`).join('. ')}</Banner> : null}
            {quote.depositCents > 0 ? <Banner tone="warning" title={`Deposit of ${fmt(quote.depositCents)}`}>{`The shop holds a deposit. It is refunded if you cancel at least ${policy.freeCancelHours} hours ahead.`}</Banner> : null}
            <Tonal level="surfaceContainer" style={{gap: 8}}>
              <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>Cancellation policy</Text>
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Free until ${weekdayOf(slot.startMs - policy.freeCancelHours * 3600000, s.tz)} ${timeOf(slot.startMs - policy.freeCancelHours * 3600000, s.tz)} (${policy.freeCancelHours} hours before), then a fee of ${policy.feeKind === 'fixed' ? fmt(policy.feeValue) : `${policy.feeValue / 100} percent`}. Times are in the shop time zone.`}</Text>
            </Tonal>
            {b.holdEndsAt ? <Countdown endsAt={b.holdEndsAt} duration={HOLD_MS} format={(t) => `We are holding this time for you: ${t}`} onExpired={() => patch({step: 2, slot: null, holdEndsAt: null, message: null, waitlistEntryId: null})} /> : null}
          </View>
        ) : null}
      </ScrollView>
      {b.phase === 'edit' ? (
        <Tonal level="surfaceContainerHigh" pad={12} style={{flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 0, borderTopLeftRadius: shape.extraLarge, borderTopRightRadius: shape.extraLarge}}>
          <View style={{flexGrow: 1, flexShrink: 1, flexBasis: 72, minWidth: 72}}>
            <Text numberOfLines={1} style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{durationMin ? duration(durationMin) : 'No service yet'}</Text>
            <Num numberOfLines={1} style={[typescale.titleMedium, {color: colors.onSurface}]}>{quote ? fmt(quote.totalCents) : selected.length ? fmt(selected.reduce((a, x) => a + x.priceCents, 0)) : ' '}</Num>
          </View>
          {b.step > 0 ? <Button variant="text" size="m" onPress={() => go(b.step - 1)}>Back</Button> : null}
          {b.step < 3 ? <Button variant="filled" size="m" disabled={!canNext} onPress={() => go(b.step + 1)}>Next</Button> : <Button variant="filled" size="m" icon={<Icon name="check" />} onPress={confirm}>Confirm booking</Button>}
        </Tonal>
      ) : null}
    </View>
  );
}
