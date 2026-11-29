import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {SearchBar} from '../../../components/expressive/SearchBar';
import {Carousel} from '../../../components/expressive/Carousel';
import {Chip} from '../../../components/collections/Chip';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Rating} from '../../../components/forms/Rating';
import {FlowGrid} from '../grid';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState} from '../../_shared';
import {places, CUISINES, filterPlaces, money, type Place} from '../data';
import type {FgState} from '../ui';

function PlaceCard({p, onOpen}: {p: Place; onOpen: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <Card variant="outlined" style={{overflow: 'hidden'}}>
      <Pressable onPress={onOpen} accessibilityRole="button" style={{minHeight: 48}}>
        <Placeholder seed={p.id} height={110} radius={0} />
        <View style={{padding: 12, paddingBottom: 4, gap: 4}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{p.name}</Text>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{p.cuisine} · {p.minutes} min · {money(p.fee)} delivery</Text>
        </View>
      </Pressable>
      <View style={{paddingHorizontal: 12, paddingBottom: 12}}>
        <Rating value={p.rating} readOnly size={16} count={p.reviews} label={`${p.rating} out of 5`} />
      </View>
    </Card>
  );
}

export function Discover() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FgState>();
  const results = filterPlaces(places, {query: s.query, cuisines: s.cuisines, veg: s.veg, maxMinutes: s.fast ? 30 : Infinity});
  const open = (id: string) => { set({placeId: id, menuTab: 'Mains'}); nav.select('restaurant'); };
  const toggle = (c: string) => set({cuisines: s.cuisines.includes(c) ? s.cuisines.filter((x) => x !== c) : [...s.cuisines, c]});
  const clear = () => set({query: '', cuisines: [], veg: false, fast: false});
  return (
    <ScreenScroll>
      <SearchBar value={s.query} placeholder="Search food or restaurants" accessibilityLabel="Search food or restaurants" onChangeText={(t) => set({query: t})} leading={<Icon name="search" />} />
      {s.promoBanner ? (
        <Banner tone="info" icon="local_offer" title="Welcome offer" onDismiss={() => set({promoBanner: false})}
          actions={[{label: 'Use code', onPress: () => { set({promoInput: 'WELCOME10'}); nav.select('cart'); }}]}>
          Use code WELCOME10 for 10% off your first order.
        </Banner>
      ) : null}
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {CUISINES.map((c) => <Chip key={c} variant="filter" label={c} selected={s.cuisines.includes(c)} onPress={() => toggle(c)} />)}
        <Chip variant="filter" label="Vegetarian friendly" icon="eco" selected={s.veg} onPress={() => set({veg: !s.veg})} />
        <Chip variant="filter" label="Under 30 min" icon="schedule" selected={s.fast} onPress={() => set({fast: !s.fast})} />
      </View>
      {!s.query && !s.cuisines.length && !s.veg && !s.fast ? (
        <>
          <SectionTitle>Popular tonight</SectionTitle>
          <Carousel variant="multi-browse" label="Popular restaurants"
            items={[...places].sort((a, b) => b.reviews - a.reviews).slice(0, 4).map((p) => ({key: p.id, label: p.name, supporting: `${p.cuisine} · ${p.minutes} min`, media: <Placeholder seed={`hero-${p.id}`} height={140} radius={0} />}))}
            onSelect={(it) => open(String(it.key))} />
        </>
      ) : null}
      <SectionTitle>{`${results.length} ${results.length === 1 ? 'place' : 'places'} near you`}</SectionTitle>
      {results.length ? (
        <FlowGrid minItem={240}>{results.map((p) => <PlaceCard key={p.id} p={p} onOpen={() => open(p.id)} />)}</FlowGrid>
      ) : (
        <EmptyState variant="noResults" headline="No places match" body="Try removing a filter or searching for something else." action={{label: 'Clear filters', onPress: clear}} />
      )}
    </ScreenScroll>
  );
}
