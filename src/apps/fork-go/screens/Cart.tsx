import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {TextField} from '../../../components/forms/TextField';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {placeById, setQty, totals, money, PROMOS, SIZES, EXTRAS, type Order, type Line} from '../data';
import {Choice, Toast, type FgState} from '../ui';

const label = (k: string) => SIZES.find((x) => x.key === k)?.label ?? EXTRAS.find((x) => x.key === k)?.label ?? k;

export function Cart() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FgState>();
  const place = placeById(s.placeId);
  const t = totals(s.cart, {mode: s.mode, fee: place.fee, tipPct: s.tipPct, promo: s.promo});

  const change = (l: Line, qty: number) => {
    if (qty > 0) return set({cart: setQty(s.cart, l.key, qty)});
    set({cart: setQty(s.cart, l.key, 0), undo: l, toast: `${l.name} removed`});
  };
  const applyPromo = () => {
    const code = s.promoInput.trim().toUpperCase();
    if (PROMOS[code]) set({promo: code, promoMsg: `${code} applied: ${Math.round(PROMOS[code] * 100)}% off`});
    else set({promo: '', promoMsg: code ? 'That code is not valid. Check it and try again.' : 'Enter a code first.'});
  };
  const place_ = () => {
    if (s.mode === 'delivery' && s.address.trim().length < 5) return set({addressError: 'Enter a delivery address with at least 5 characters'});
    const id = `FG-${1043 + s.orders.length - 2}`;
    const order: Order = {id, placeId: place.id, place: place.name, lines: s.cart, total: t.total, mode: s.mode, stage: 0, day: 0, rated: 0};
    set({orders: [order, ...s.orders], cart: [], promo: '', promoInput: '', promoMsg: '', addressError: '', ordersTab: 'active', toast: '', undo: null});
    nav.select('orders');
    nav.push({screen: 'order', params: {id}, title: `Order ${id}`});
  };

  if (!s.cart.length) {
    return (
      <ScreenScroll maxWidth={560}>
        <EmptyState icon="shopping_cart" headline="Your cart is empty" body="Add dishes from a restaurant and they will show up here."
          action={{label: 'Browse restaurants', onPress: () => nav.select('discover')}} />
        <Toast />
      </ScreenScroll>
    );
  }
  return (
    <ScreenScroll maxWidth={640}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>From {place.name}</Text>
      <Card variant="outlined">
        {s.cart.map((l, i) => (
          <View key={l.key}>
            {i ? <Divider /> : null}
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 4, padding: 12}}>
              <View style={{flex: 1}}>
                <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{l.name}</Text>
                {l.options.length ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{l.options.map(label).join(', ')}</Text> : null}
                <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{money(l.price * l.qty)}</Text>
              </View>
              <IconButton icon={<Icon name={l.qty === 1 ? 'delete' : 'remove'} />} accessibilityLabel={l.qty === 1 ? `Remove ${l.name}` : `Fewer ${l.name}`} onPress={() => change(l, l.qty - 1)} />
              <Text accessibilityLabel={`${l.qty} of ${l.name}`} style={[typescale.titleMedium, {color: colors.onSurface, minWidth: 20, textAlign: 'center'}]}>{l.qty}</Text>
              <IconButton icon={<Icon name="add" />} accessibilityLabel={`More ${l.name}`} onPress={() => change(l, l.qty + 1)} />
            </View>
          </View>
        ))}
      </Card>
      <SectionTitle>Delivery</SectionTitle>
      <SegmentedButton accessibilityLabel="Order type" segments={[{key: 'delivery', label: 'Delivery'}, {key: 'pickup', label: 'Pickup'}]} selected={[s.mode]} onChange={(k) => k[0] && set({mode: k[0] as 'delivery' | 'pickup'})} />
      {s.mode === 'delivery' ? (
        <>
          <TextField variant="outlined" label="Delivery address" value={s.address} error={!!s.addressError} errorText={s.addressError}
            onChangeText={(v) => set({address: v, addressError: ''})} />
          <Choice kind="check" label="Leave at the door" selected={s.leaveAtDoor} onChange={() => set({leaveAtDoor: !s.leaveAtDoor})} />
        </>
      ) : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Pick up at {place.name}. No delivery fee.</Text>}
      <SectionTitle>Tip</SectionTitle>
      <SegmentedButton accessibilityLabel="Tip" segments={[0, 10, 15, 20].map((n) => ({key: String(n), label: n ? `${n}%` : 'None'}))} selected={[String(s.tipPct)]} onChange={(k) => k[0] && set({tipPct: Number(k[0])})} />
      <SectionTitle>Promo code</SectionTitle>
      <View style={{flexDirection: 'row', gap: 8, alignItems: 'flex-start'}}>
        <View style={{flex: 1}}><TextField variant="outlined" label="Code" value={s.promoInput} onChangeText={(v) => set({promoInput: v, promoMsg: ''})} autoCapitalize="characters"
          error={!!s.promoMsg && !s.promo} errorText={s.promo ? undefined : s.promoMsg} supporting={s.promo ? s.promoMsg : undefined} /></View>
        <Button variant="tonal" size="m" onPress={applyPromo}>Apply</Button>
      </View>
      <Card variant="filled" style={{padding: 16, gap: 6}}>
        {([['Subtotal', t.subtotal], ['Discount', -t.discount], ['Delivery fee', t.fee], ['Tax', t.tax], ['Tip', t.tip]] as [string, number][]).filter(([k, v]) => v !== 0 || k === 'Subtotal').map(([k, v]) => (
          <View key={k} style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{k}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{money(v)}</Text>
          </View>
        ))}
        <Divider />
        <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Total</Text>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{money(t.total)}</Text>
        </View>
      </Card>
      <Button variant="filled" size="m" onPress={place_}>{`Place order · ${money(t.total)}`}</Button>
      <Toast />
    </ScreenScroll>
  );
}
