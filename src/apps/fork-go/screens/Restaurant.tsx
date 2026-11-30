import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Tabs} from '../../../components/navigation/Tabs';
import {Rating} from '../../../components/forms/Rating';
import {FabMenu} from '../../../components/expressive/FabMenu';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, Placeholder, useAppNav, useAppState} from '../../_shared';
import {SECTIONS, placeById, addLine, money} from '../data';
import {Toast, type FgState} from '../ui';

export function Restaurant() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FgState>();
  const p = placeById(s.placeId);
  const fav = s.favorites.includes(p.id);
  const my = s.ratings[p.id] ?? 0;
  const items = p.menu.filter((m) => m.section === s.menuTab);
  const count = s.cart.reduce((n, l) => n + l.qty, 0);
  const add = (id: string) => {
    const m = p.menu.find((x) => x.id === id)!;
    set({cart: addLine(s.cart, m, []), toast: `${m.name} added to cart`, undo: null});
  };
  const toggleFav = () => set({favorites: fav ? s.favorites.filter((x) => x !== p.id) : [...s.favorites, p.id], toast: fav ? 'Removed from favorites' : 'Saved to favorites', undo: null, menuOpen: false});
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={720}>
        <Placeholder seed={`hero-${p.id}`} height={150} />
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <View style={{flex: 1}}>
            <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{p.name}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{p.blurb} {p.minutes} min, {money(p.fee)} delivery.</Text>
          </View>
          <IconButton icon={<Icon name="favorite" filled={fav} />} accessibilityLabel={fav ? 'Remove from favorites' : 'Save to favorites'} onPress={toggleFav} />
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'}}>
          <Rating value={my || Math.round(p.rating)} onChange={(v) => set({ratings: {...s.ratings, [p.id]: v}, toast: `You rated ${p.name} ${v} out of 5`, undo: null})} label={my ? `Your rating: ${my} out of 5` : `Rated ${p.rating} out of 5. Tap to rate`} count={p.reviews} />
          <Chip variant="assist" icon="shopping_cart" label={count ? `Cart: ${count}` : 'Cart is empty'} onPress={() => nav.select('cart')} />
        </View>
        <Tabs variant="secondary" tabs={SECTIONS.map((k) => ({key: k, label: k}))} activeKey={s.menuTab} onChange={(k) => set({menuTab: k})} />
        {items.length ? (
          <Card variant="outlined">
            {items.map((m, i) => (
              <View key={m.id}>
                {i ? <Divider /> : null}
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12}}>
                  <View style={{flex: 1, gap: 2}}>
                    <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{m.name}</Text>
                    <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{m.blurb}</Text>
                    <Text style={[typescale.labelLarge, {color: colors.primary}]}>{money(m.price)}{m.veg ? ' · Vegetarian' : ''}</Text>
                  </View>
                  <IconButton icon={<Icon name="tune" />} accessibilityLabel={`Customize ${m.name}`} onPress={() => nav.push({screen: 'item', params: {id: m.id}, title: m.name})} />
                  <Button variant="tonal" size="m" accessibilityLabel={`Add ${m.name}`} onPress={() => add(m.id)}>Add</Button>
                </View>
              </View>
            ))}
          </Card>
        ) : <EmptyState headline="Nothing in this section" body="Pick another tab to see more dishes." compact />}
        <Toast />
        <View style={{height: 88}} />
      </ScreenScroll>
      <FabMenu
        style={{position: 'absolute', end: 16, bottom: 16}}
        open={s.menuOpen} onToggle={() => set({menuOpen: !s.menuOpen})} icon={<Icon name="more_horiz" />} closeIcon={<Icon name="close" />}
        items={[
          {key: 'cart', label: 'Open cart', icon: <Icon name="shopping_cart" />, onPress: () => { set({menuOpen: false}); nav.select('cart'); }},
          {key: 'fav', label: fav ? 'Remove favorite' : 'Save favorite', icon: <Icon name="favorite" filled={fav} />, onPress: toggleFav},
          {key: 'share', label: 'Share link', icon: <Icon name="share" />, onPress: () => set({menuOpen: false, toast: `Link to ${p.name} copied`, undo: null})},
        ]}
      />
    </View>
  );
}
