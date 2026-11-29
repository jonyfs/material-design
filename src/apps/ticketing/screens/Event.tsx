import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Countdown} from '../../../components/collections/Countdown';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Chip} from '../../../components/collections/Chip';
import {NeonCard} from '../../../components/futurist/NeonCard';
import {BottomSheet} from '../../../components/sheets/BottomSheet';
import {Stepper} from '../../../components/navigation/Stepper';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {MaskedField} from '../../../components/forms/MaskedField';
import {SignaturePad} from '../../../components/forms/SignaturePad';
import {TextField} from '../../../components/forms/TextField';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, fixtures as f} from '../../_shared';
import {eventById, logic, tiersLeft, when} from '../data';
import {emptyCheckout, type GateState} from '../state';
import {Muted, KV} from '../ui';
import {undoOrder, useToast} from '../toast';

export function EventPage() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<GateState>();
  const e0 = eventById(s.selected);
  const e = {...e0, tiers: tiersLeft(e0, s.tickets)};
  const q = logic.quote(e.tiers, s.cart, s.promo);
  const {toast, clear} = useToast('event');
  const co = s.checkout;
  const patchCo = (p: Partial<typeof co>) => set({checkout: {...co, ...p}});
  const setQty = (id: string, v: number) => set({cart: {...s.cart, [id]: v}});
  const tryPromo = () => {
    const p = logic.applyPromo(s.promoText);
    set({promo: p, promoError: p ? null : 'That code is not valid. Try EARLY10.'});
  };
  const openCheckout = () => set({checkout: {...emptyCheckout(), open: true}, holdEnd: Date.now() + 600000}); // wall clock on purpose: the seat hold counts real seconds
  const errs = {
    name: co.name.trim().length < 2 ? 'Enter the name on the ticket' : null,
    email: /^\S+@\S+\.\S+$/.test(co.email) ? null : 'Enter a valid email address',
    card: co.cardValid ? null : 'Enter a valid card number',
    sig: co.signature ? null : 'Sign or type your name to accept the waiver',
  };
  const next = () => {
    patchCo({tried: true});
    if (co.step === 0 && (errs.name || errs.email)) return;
    if (co.step === 0) return patchCo({step: 1, tried: false});
    if (co.step === 1 && errs.sig) return;
    if (co.step === 1) return patchCo({step: 2, tried: false});
    if (errs.card) return;
    // Seats may have gone while the sheet was open: re-check against the current stock before charging.
    const stock = tiersLeft(eventById(s.selected), s.tickets);
    if (stock.some((t) => (s.cart[t.id] || 0) > t.left)) {
      set({cart: Object.fromEntries(stock.map((t) => [t.id, Math.min(s.cart[t.id] || 0, t.left)])), checkout: emptyCheckout(), holdEnd: null, toast: {screen: 'event', msg: 'Not enough seats left. Your cart was updated.'}});
      return;
    }
    const ids: string[] = [];
    const made = e.tiers.flatMap((t) => Array.from({length: s.cart[t.id] || 0}, () => t));
    const shares = logic.splitTotal(made.map((t) => t.price), q.total);
    const tickets = made.map((t, i) => { const id = `t${s.seq + i + 1}`; ids.push(id); return {id, eventId: e.id, tier: t.id, code: logic.ticketCode(e.id, s.seq + i), status: 'valid' as const, paid: shares[i], holder: co.name.trim(), email: co.email.trim()}; });
    set({tickets: [...s.tickets, ...tickets], seq: s.seq + made.length, cart: {}, promo: null, promoText: '', checkout: emptyCheckout(), holdEnd: null, toast: {screen: 'event', msg: `Order placed: ${made.length} ticket${made.length === 1 ? '' : 's'}`, undo: {kind: 'order', ids}}});
  };
  const tierName = (id: string) => e.tiers.find((t) => t.id === id)?.name ?? id;
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={760}>
        <Placeholder seed={e.id} height={160} />
        <NeonCard accent="primary">
          <View style={{padding: 16, gap: 4}}>
            <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{e.title}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`${when(e)} · ${e.venue}`}</Text>
            <Muted>{e.blurb}</Muted>
          </View>
        </NeonCard>
        {e.tiers.some((t) => t.left <= 3) ? <Banner tone="warning" title="Selling fast">Some ticket types have only a few seats left.</Banner> : null}
        <SectionTitle>Tickets</SectionTitle>
        {e.tiers.map((t) => (
          <View key={t.id} style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'}}>
            <View style={{flexShrink: 1}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{t.name}</Text>
              <Muted>{`${f.money(t.price)} · ${t.left} left`}</Muted>
            </View>
            <NumberStepper label={`${t.name} quantity`} value={s.cart[t.id] || 0} min={0} max={Math.min(t.left, logic.MAX_PER_ORDER)} onChange={(v) => (v < (s.cart[t.id] || 0) || logic.canAdd(e.tiers, s.cart, t.id)) && setQty(t.id, v)} />
          </View>
        ))}
        <View style={{flexDirection: 'row', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap'}}>
          <View style={{flex: 1, minWidth: 160}}>
            <TextField variant="outlined" label="Promo code" value={s.promoText} error={!!s.promoError} errorText={s.promoError ?? undefined} supporting={s.promo ? `${s.promo.pct}% off applied` : undefined}
              autoCapitalize="characters" onChangeText={(t) => set({promoText: t, promoError: null})} />
          </View>
          <Button variant="tonal" size="m" disabled={!s.promoText.trim()} onPress={tryPromo}>Apply</Button>
        </View>
        <View>
          <KV k="Subtotal" v={f.money(q.subtotal)} />
          {q.discount ? <KV k="Promo" v={`-${f.money(q.discount)}`} /> : null}
          <KV k="Service fee" v={f.money(q.fee)} />
          <KV k="Total" v={f.money(q.total)} />
        </View>
        <Button variant="filled" size="m" disabled={q.count === 0} onPress={openCheckout}>{q.count ? `Checkout, ${f.money(q.total)}` : 'Choose tickets'}</Button>
        <Snackbar inline open={!!toast} action={toast?.undo ? {label: 'Undo', onPress: () => undoOrder(s, set)} : {label: 'Dismiss', onPress: clear}} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
        {toast?.undo ? <Button variant="text" size="m" onPress={() => nav.select('tickets')}>View my tickets</Button> : null}
      </ScreenScroll>
      <BottomSheet open={co.open} variant="modal" height="85%" onDismiss={() => set({checkout: emptyCheckout(), holdEnd: null})}
        header={<View style={{paddingHorizontal: 24, paddingBottom: 8, gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>Checkout</Text>
          {s.holdEnd ? <Countdown endsAt={s.holdEnd} duration={600} warnBelow={60} onExpired={() => set({checkout: emptyCheckout(), holdEnd: null, toast: {screen: 'event', msg: 'Seat hold expired. Choose your tickets again.'}})} /> : null}
        </View>}>
        <View style={{padding: 24, gap: 16}}>
          <Stepper steps={[{label: 'Details'}, {label: 'Waiver'}, {label: 'Pay'}]} active={co.step} />
          {co.step === 0 ? (
            <>
              <TextField variant="outlined" label="Name on ticket" value={co.name} error={co.tried && !!errs.name} errorText={errs.name ?? undefined} onChangeText={(t) => patchCo({name: t})} />
              <TextField variant="outlined" label="Email" value={co.email} keyboardType="email-address" error={co.tried && !!errs.email} errorText={errs.email ?? undefined} onChangeText={(t) => patchCo({email: t})} />
            </>
          ) : null}
          {co.step === 1 ? (
            <>
              <Muted>By signing you accept the entry waiver for this demo event.</Muted>
              {co.typed ? (
                <>
                  <TextField variant="outlined" label="Type your full name to sign" value={co.signature.replace('typed:', '')} onChangeText={(t) => patchCo({signature: t.trim() ? `typed:${t}` : ''})} />
                  <Button variant="text" size="m" onPress={() => patchCo({typed: false, signature: ''})}>Draw instead</Button>
                </>
              ) : <SignaturePad label="Sign here" onChange={(p) => patchCo({signature: p})} onTypeInstead={() => patchCo({typed: true, signature: ''})} />}
              {co.tried && errs.sig ? <Text style={[typescale.bodySmall, {color: colors.error}]}>{errs.sig}</Text> : null}
            </>
          ) : null}
          {co.step === 2 ? (
            <>
              <KV k="Order total" v={f.money(q.total)} />
              <MaskedField format="card" label="Card number" showExample supporting="Demo card: 4242 4242 4242 4242" value={co.card} onChangeText={(raw) => patchCo({card: raw})} onValidChange={(v) => patchCo({cardValid: v})} />
              {co.tried && errs.card ? <Text style={[typescale.bodySmall, {color: colors.error}]}>{errs.card}</Text> : null}
            </>
          ) : null}
          <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 8}}>
            <Button variant="outlined" size="m" onPress={() => (co.step === 0 ? set({checkout: emptyCheckout(), holdEnd: null}) : patchCo({step: co.step - 1, tried: false}))}>{co.step === 0 ? 'Cancel' : 'Back'}</Button>
            <Button variant="filled" size="m" onPress={next}>{co.step === 2 ? `Pay ${f.money(q.total)}` : 'Continue'}</Button>
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}
