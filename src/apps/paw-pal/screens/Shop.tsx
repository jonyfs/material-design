import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {SearchBar} from '../../../components/expressive/SearchBar';
import {Chip} from '../../../components/collections/Chip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Rating} from '../../../components/forms/Rating';
import {TextField} from '../../../components/forms/TextField';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {FlowGrid} from '../grid';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, type Route} from '../../_shared';
import {products, CATEGORIES, CODES, shopTotals, money} from '../data';
import {Toast, type PawState} from '../ui';

function addToCart(s: PawState, id: string) {
  const p = products.find((x) => x.id === id)!;
  const hit = s.cart.find((l) => l.id === id);
  return {cart: hit ? s.cart.map((l) => (l.id === id ? {...l, qty: l.qty + 1} : l)) : [...s.cart, {id, name: p.name, price: p.price, qty: 1}], toast: `${p.name} added to cart`};
}

export function Shop() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const q = s.shopQuery.trim().toLowerCase();
  const list = products.filter((p) => (s.shopCat === 'All' || p.category === s.shopCat) && (!q || p.name.toLowerCase().includes(q) || p.pet.toLowerCase().includes(q)));
  const count = s.cart.reduce((n, l) => n + l.qty, 0);
  const t = shopTotals(s.cart, s.promo);
  const applyPromo = () => {
    const code = s.promoInput.trim().toUpperCase();
    set(CODES[code] ? {promo: code, promoMsg: `${code} applied: ${CODES[code] * 100}% off`} : {promo: '', promoMsg: code ? 'That code is not valid. Check it and try again.' : 'Enter a code first.'});
  };
  const setQty = (id: string, qty: number) => set({cart: s.cart.flatMap((l) => (l.id !== id ? [l] : qty > 0 ? [{...l, qty}] : []))});
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={880}>
        <SearchBar value={s.shopQuery} placeholder="Search food, toys and care" accessibilityLabel="Search food, toys and care" leading={<Icon name="search" />} onChangeText={(v) => set({shopQuery: v})} />
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
          {['All', ...CATEGORIES].map((c) => <Chip key={c} variant="filter" label={c} selected={s.shopCat === c} onPress={() => set({shopCat: c})} />)}
          <Chip variant="assist" icon="shopping_cart" label={`Cart (${count})`} onPress={() => set({cartOpen: true})} />
        </View>
        {list.length ? (
          <FlowGrid minItem={200}>
            {list.map((p) => (
              <Card key={p.id} variant="outlined" style={{overflow: 'hidden'}}>
                <Pressable accessibilityRole="button" onPress={() => nav.push({screen: 'product', params: {id: p.id}, title: p.name})} style={{minHeight: 48}}>
                  <Placeholder seed={p.id} height={90} radius={0} />
                  <View style={{padding: 12, paddingBottom: 4, gap: 2}}>
                    <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{p.name}</Text>
                    <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{p.pet} · {money(p.price)}</Text>
                  </View>
                </Pressable>
                <View style={{paddingHorizontal: 12, paddingBottom: 12, gap: 8}}>
                  <Rating value={p.rating} readOnly size={16} label={`${p.rating} out of 5`} />
                  <Button variant="tonal" size="m" accessibilityLabel={`Add ${p.name}`} onPress={() => set(addToCart(s, p.id))}>Add</Button>
                </View>
              </Card>
            ))}
          </FlowGrid>
        ) : <EmptyState variant="noResults" headline="Nothing found" body="Try another word or category." action={{label: 'Clear search', onPress: () => set({shopQuery: '', shopCat: 'All'})}} />}
        <Toast />
      </ScreenScroll>
      <SideSheet open={s.cartOpen} variant="modal" headline="Your cart" onDismiss={() => set({cartOpen: false})} width={340}
        actions={s.cart.length ? <Button variant="filled" size="m" onPress={() => set({cart: [], promo: '', promoInput: '', promoMsg: '', cartOpen: false, toast: `Order placed, ${money(t.total)} total`})}>{`Checkout · ${money(t.total)}`}</Button> : undefined}>
        {s.cart.length ? (
          <View style={{gap: 8}}>
            {s.cart.map((l) => (
              <View key={l.id} style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                <View style={{flex: 1}}>
                  <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{l.name}</Text>
                  <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{money(l.price * l.qty)}</Text>
                </View>
                <IconButton icon={<Icon name={l.qty === 1 ? 'delete' : 'remove'} />} accessibilityLabel={l.qty === 1 ? `Remove ${l.name}` : `Fewer ${l.name}`} onPress={() => setQty(l.id, l.qty - 1)} />
                <Text accessibilityLabel={`${l.qty} of ${l.name}`} style={[typescale.titleSmall, {color: colors.onSurface, minWidth: 16, textAlign: 'center'}]}>{l.qty}</Text>
                <IconButton icon={<Icon name="add" />} accessibilityLabel={`More ${l.name}`} onPress={() => setQty(l.id, l.qty + 1)} />
              </View>
            ))}
            <Divider />
            <TextField variant="outlined" label="Promo code" value={s.promoInput} onChangeText={(v) => set({promoInput: v, promoMsg: ''})} error={!!s.promoMsg && !s.promo} errorText={s.promo ? undefined : s.promoMsg} supporting={s.promo ? s.promoMsg : 'Try PAWS10'} />
            <Button variant="tonal" size="m" onPress={applyPromo}>Apply code</Button>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Subtotal {money(t.subtotal)}{t.discount ? ` · Discount -${money(t.discount)}` : ''} · {t.shipping ? `Shipping ${money(t.shipping)}` : 'Free shipping'}</Text>
          </View>
        ) : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Your cart is empty. Add food, toys or care items from the shop.</Text>}
      </SideSheet>
    </View>
  );
}

export function ProductDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<PawState>();
  const p = products.find((x) => x.id === route.params?.id) ?? products[0];
  return (
    <ScreenScroll maxWidth={520}>
      <Placeholder seed={p.id} height={160} />
      <SectionTitle>{p.name}</SectionTitle>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{p.blurb} For {p.pet.toLowerCase()}s.</Text>
      <Text style={[typescale.headlineSmall, {color: colors.onSurface}]}>{money(p.price)}</Text>
      <Rating value={p.rating} readOnly label={`${p.rating} out of 5`} />
      <Button variant="filled" size="m" icon={<Icon name="add_shopping_cart" />} onPress={() => set(addToCart(s, p.id))}>Add to cart</Button>
      <Toast />
    </ScreenScroll>
  );
}
