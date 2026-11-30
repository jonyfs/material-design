import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, type Route} from '../../_shared';
import {places, SIZES, EXTRAS, addLine, sizeExtra, extraPrice, money} from '../data';
import {Choice, type FgState} from '../ui';

export function ItemDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FgState>();
  const m = places.flatMap((p) => p.menu).find((x) => x.id === route.params?.id) ?? places[0].menu[0];
  const [size, setSize] = React.useState('regular');
  const [extras, setExtras] = React.useState<string[]>([]);
  const price = m.price + sizeExtra(size) + extras.reduce((n, k) => n + extraPrice(k), 0);
  const add = () => {
    const opts = [size, ...extras];
    set({cart: addLine(s.cart, {id: m.id, name: m.name, price}, opts), toast: `${m.name} added to cart`, undo: null});
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={560}>
      <Placeholder seed={`dish-${m.id}`} height={160} />
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{m.name}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{m.blurb}</Text>
      {m.veg ? <Text style={[typescale.labelLarge, {color: colors.primary}]}>Vegetarian</Text> : null}
      <Divider />
      <SectionTitle>Size</SectionTitle>
      {SIZES.map((z) => (
        <Choice key={z.key} kind="radio" label={z.label} hint={z.extra ? `+${money(z.extra)}` : 'Included'} selected={size === z.key} onChange={() => setSize(z.key)} />
      ))}
      <SectionTitle>Extras</SectionTitle>
      {EXTRAS.map((e) => (
        <Choice key={e.key} kind="check" label={e.label} hint={e.extra ? `+${money(e.extra)}` : undefined} selected={extras.includes(e.key)}
          onChange={() => setExtras(extras.includes(e.key) ? extras.filter((k) => k !== e.key) : [...extras, e.key])} />
      ))}
      <Button variant="filled" size="m" onPress={add}>{`Add to cart · ${money(price)}`}</Button>
    </ScreenScroll>
  );
}
