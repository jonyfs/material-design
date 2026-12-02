import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {Icon} from '../../../../../components/core/Icon';
import {Dialog} from '../../../../../components/collections/Dialog';
import {Snackbar} from '../../../../../components/collections/Snackbar';
import {Banner} from '../../../../../components/collections/Banner';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {Rating} from '../../../../../components/forms/Rating';
import {Divider} from '../../../../../components/core/Divider';
import {ScreenScroll, WithOverlay, useAppNav, useAppState} from '../../../../_shared';
import type {Route} from '../../../../_shared';
import {ui} from '../../../features/engine/engine';
import {useVisits, liveStatus} from './visitList';
import {money, timeOf, weekdayOf, dateOf, duration, personName} from '../../../features/ui/fmt';
import {useSuite, useGap} from '../../../features/suite/suite';
import {Block, Tonal, VisitStatus, Num, BarberAvatar, LiveChair} from '../../../features/ui/ui';
import {useToast, undoToast, initialBook, type ClientState} from '../state';

function Row({k, v, strong}: {k: string; v: string; strong?: boolean}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, minHeight: 32, alignItems: 'center'}}>
      <Text style={[strong ? typescale.titleMedium : typescale.bodyMedium, {color: strong ? colors.onSurface : colors.onSurfaceVariant, flexShrink: 1}]}>{k}</Text>
      <Num style={[strong ? typescale.titleMedium : typescale.bodyMedium, {color: colors.onSurface, textAlign: 'right'}]}>{v}</Num>
    </View>
  );
}

/** One visit: what was booked at which price (snapshots), the receipt, the review, and cancelling with the fee shown first. */
export function VisitDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const nav = useAppNav();
  const gap = useGap();
  const [st, set] = useAppState<ClientState>();
  const {toast, clear} = useToast('visit');
  const [asking, setAsking] = React.useState(false);
  const keepRef = React.useRef<HTMLElement | null>(null);
  const id = String(route.params?.id ?? '');
  const all = useVisits().all;
  const appt = all.find((a) => a.id === id);
  if (!appt) return <EmptyState variant="empty" headline="Visit not found" body="It may have been removed. Go back to your visits." action={{label: 'Back', onPress: nav.back}} />;
  const items = appt.session
    ? appt.session.items.map((i) => ({id: i.serviceId, serviceId: i.serviceId, nameSnapshot: i.name, priceCentsSnapshot: i.priceCents}))
    : s.ds.appointmentItems.filter((i) => i.appointmentId === appt.id);
  const pay = s.ds.payments.find((p) => p.appointmentId === appt.id);
  const review = s.ds.reviews.find((r) => r.appointmentId === appt.id);
  const barber = s.ds.memberships.find((m) => m.id === appt.membershipId);
  const barberName = barber ? personName(s.ds, barber.personId) : 'Your barber';
  const cancelled = st.cancelled.includes(appt.id);
  const status = liveStatus(appt, s.nowMs, cancelled);
  const open = !cancelled && (appt.status === 'confirmed' || appt.status === 'proposed') && appt.startMs >= s.nowMs;
  const rebook = () => {
    const ids = items.map((i) => i.serviceId).filter((x): x is string => !!x);
    set({book: {...initialBook, serviceIds: ids, barberId: appt.membershipId, step: 2}});
    nav.select('book');
  };
  const preview = open ? ui.cancelPreview(s.ds, appt, s.nowMs) : null;
  const fmt = (c: number) => money(c, s.currency);
  const deadline = preview ? `${weekdayOf(preview.freeUntilMs, s.tz)} ${timeOf(preview.freeUntilMs, s.tz)}` : '';
  const feeText = preview
    ? preview.fee.outcome === 'free'
      ? `No charge. You can cancel for free until ${deadline}.${appt.depositCents ? ` Your deposit of ${fmt(appt.depositCents)} is refunded.` : ''}`
      : `A fee of ${fmt(preview.fee.feeCents)} applies because the visit starts in less than ${preview.freeCancelHours} hours.${preview.fee.depositKeptCents ? ` ${fmt(preview.fee.depositKeptCents)} of your deposit covers it.` : ''}${preview.fee.depositRefundCents ? ` ${fmt(preview.fee.depositRefundCents)} is refunded.` : ''}`
    : '';
  const confirmCancel = () => {
    setAsking(false);
    set({cancelled: [...st.cancelled, appt.id], toast: {screen: 'visit', msg: `Visit on ${weekdayOf(appt.startMs, s.tz)} cancelled. ${preview?.fee.outcome === 'fee' ? `Fee ${fmt(preview.fee.feeCents)}.` : 'No fee.'}`, undo: {kind: 'cancel', id: appt.id}}});
  };
  return (
    <WithOverlay
      overlay={
        <Dialog open={asking} role="alertdialog" headline="Cancel this visit?" icon={<Icon name="event_busy" />} onDismiss={() => setAsking(false)} initialFocusRef={keepRef}
          dismissLabel="Keep the visit"
          actions={<>
            <Button ref={keepRef} variant="text" size="m" onPress={() => setAsking(false)}>Keep visit</Button>
            <Button variant="filled" size="m" onPress={confirmCancel}>{preview?.fee.outcome === 'fee' ? `Cancel and pay ${fmt(preview.fee.feeCents)}` : 'Cancel visit'}</Button>
          </>}>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{feeText}</Text>
        </Dialog>
      }>
      <ScreenScroll maxWidth={720}>
        <View style={{gap}}>
          <Tonal level="surfaceContainer" style={{gap: 12}}>
            <VisitStatus status={status} />
            <Num style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`${weekdayOf(appt.startMs, s.tz)}, ${dateOf(appt.startMs, s.tz)}`}</Num>
            <Num style={[typescale.titleLarge, {color: colors.onSurface}]}>{`${timeOf(appt.startMs, s.tz)} to ${timeOf(appt.endMs, s.tz)}`}</Num>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
              {barber ? <BarberAvatar member={barber} name={barberName} size={48} /> : null}
              <Text style={[typescale.bodyLarge, {color: colors.onSurface, flex: 1}]}>{`With ${barberName}, ${duration(Math.round((appt.endMs - appt.startMs) / 60000))}`}</Text>
            </View>
            {status === 'in_service' ? <LiveChair elapsedMin={Math.round((s.nowMs - appt.startMs) / 60000)} plannedMin={Math.round((appt.endMs - appt.startMs) / 60000)} /> : null}
          </Tonal>
          {cancelled ? <Banner tone="info" title="Cancelled">You cancelled this visit. Undo from the message below brings it back while it is still shown.</Banner> : null}
          <Block title="What you booked">
            <Tonal>
              {items.map((i) => <Row key={i.id} k={i.nameSnapshot} v={fmt(i.priceCentsSnapshot)} />)}
              <Divider />
              <Row k="Total" v={fmt(appt.totalCents)} strong />
              {appt.discountReason ? <Row k="Price reason" v={appt.discountReason} /> : null}
              {appt.depositCents ? <Row k="Deposit held" v={fmt(appt.depositCents)} /> : null}
            </Tonal>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Prices are copied when you book, so this receipt never changes.</Text>
          </Block>
          {pay ? (
            <Block title="Receipt">
              <Tonal>
                <Row k="Bill" v={fmt(pay.billCents)} />
                <Row k="Tip" v={fmt(pay.tipCents)} />
                <Row k={`Paid by ${String(pay.method).replace('_', ' ')}`} v={fmt(pay.amountCents)} strong />
              </Tonal>
            </Block>
          ) : null}
          {review ? (
            <Block title="Your review">
              <Tonal style={{gap: 8}}>
                <Rating value={Number(review.rating)} readOnly label="Your rating" />
                {review.comment ? <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{String(review.comment)}</Text> : null}
              </Tonal>
            </Block>
          ) : null}
          {appt.startMs < s.nowMs && !cancelled ? <Button variant="tonal" size="m" icon={<Icon name="replay" />} onPress={rebook}>Rebook this visit</Button> : null}
          {preview ? (
            <Block title="Need to change plans?">
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{feeText}</Text>
              <Button variant="outlined" size="m" icon={<Icon name="event_busy" />} onPress={() => setAsking(true)}>Cancel visit</Button>
            </Block>
          ) : null}
        </View>
      </ScreenScroll>
      <View style={{paddingHorizontal: 16, paddingBottom: 8}}>
        <Snackbar inline open={!!toast} action={toast?.undo ? {label: 'Undo', onPress: () => undoToast(st, set)} : undefined} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
      </View>
    </WithOverlay>
  );
}
