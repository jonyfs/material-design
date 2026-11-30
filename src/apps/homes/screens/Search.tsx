import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Select} from '../../../components/forms/Select';
import {RangeSlider} from '../../../components/forms/RangeSlider';
import {Slider} from '../../../components/forms/Slider';
import {Carousel} from '../../../components/expressive/Carousel';
import {ShortNavigationBar} from '../../../components/expressive/ShortNavigationBar';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {ScatterChart} from '../../../components/charts/ScatterChart';
import {ScreenScroll, SectionTitle, Grid, Placeholder, useAppNav, useAppState} from '../../_shared';
import {Txt, Row} from '../kit';
import {SaveButton, SaveToast} from '../parts';
import {homes, listings, TYPES, ALL_FEATURES, PRICE_MIN, PRICE_MAX, type HomesState} from '../data';

const fmt = (d: number) => homes.formatMoney(d * 100);

export function Search() {
  const nav = useAppNav();
  const [s, set] = useAppState<HomesState, HomesState>();
  const shown = homes.sortListings(homes.filterListings(listings, {type: s.type, price: [s.price[0] * 100, s.price[1] * 100], minBeds: s.minBeds, features: s.features}), s.sort);
  const active = (s.type ? 1 : 0) + (s.price[0] > PRICE_MIN || s.price[1] < PRICE_MAX ? 1 : 0) + (s.minBeds ? 1 : 0) + s.features.length;
  const open = (id: string) => { set({current: id}); nav.select('listing'); };
  const reset = () => set({type: '', price: [PRICE_MIN, PRICE_MAX], minBeds: 0, features: []});
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={960}>
        <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented homes and prices.</Txt>
        {/* zIndex keeps the Sort menu above the view switcher and the results that follow it. */}
        <Row gap={12} style={{zIndex: 10}}>
          <Button variant="tonal" size="m" icon={<Icon name="tune" />} onPress={() => set({sheet: true})}>{active ? `Filters (${active})` : 'Filters'}</Button>
          <View style={{flex: 1, minWidth: 180}}>
            <Select label="Sort by" value={s.sort} options={[{label: 'Price, low to high', value: 'price-asc'}, {label: 'Price, high to low', value: 'price-desc'}, {label: 'Most bedrooms', value: 'beds-desc'}, {label: 'Largest', value: 'sqft-desc'}]} onChange={(v) => set({sort: v})} />
          </View>
        </Row>
        <ShortNavigationBar activeKey={s.view} onChange={(k) => set({view: k})} items={[{key: 'list', label: 'List', icon: <Icon name="view_list" />}, {key: 'chart', label: 'Price chart', icon: <Icon name="scatter_plot" />}]} />
        <SectionTitle>{`${homes.plural(shown.length, 'home')} found`}</SectionTitle>
        {shown.length === 0 ? (
          <EmptyState compact variant="noResults" headline="No homes match" body="Widen the price range or remove a feature." action={{label: 'Reset filters', onPress: reset}} />
        ) : s.view === 'chart' ? (
          <>
            <Txt c="onSurfaceVariant">Each dot is a home: size on the horizontal axis, price in thousands of dollars on the vertical axis.</Txt>
            <ScatterChart title="Price by size" height={260} series={TYPES.map((t) => ({label: t, points: shown.filter((l) => l.type === t).map((l) => ({x: l.sqft, y: Math.round(l.price / 100000), label: l.title}))})).filter((x) => x.points.length)} />
            {shown.map((l) => <Row key={l.id}><Button variant="text" size="m" onPress={() => open(l.id)}>{`${l.title}, ${homes.formatMoney(l.price)}`}</Button></Row>)}
          </>
        ) : (
          <>
            <Carousel label="Featured homes" variant="multi-browse" items={shown.slice(0, 5).map((l) => ({key: l.id, label: `${l.title}, ${homes.formatMoney(l.price)}`, media: <Placeholder seed={l.id} height={140} />}))}
              onSelect={(it) => open(String(it.key))} />
            <Grid minItem={280}>
              {shown.map((l) => (
                <Card key={l.id} variant="outlined" style={{padding: 0, overflow: 'hidden'}}>
                  <Placeholder seed={l.id} height={110} radius={0} />
                  <View style={{padding: 16, gap: 4}}>
                    <Txt t="titleMedium">{l.title}</Txt>
                    <Txt t="titleSmall" c="primary">{homes.formatMoney(l.price)}</Txt>
                    <Txt c="onSurfaceVariant">{`${l.beds} bd · ${l.baths} ba · ${l.sqft.toLocaleString('en-US')} sq ft · ${l.type}`}</Txt>
                    <Txt t="bodySmall" c="onSurfaceVariant">{l.address}</Txt>
                    <Row><Button variant="tonal" size="m" onPress={() => open(l.id)}>{`View ${l.title}`}</Button><SaveButton id={l.id} scope="search" /></Row>
                  </View>
                </Card>
              ))}
            </Grid>
          </>
        )}
        <View style={{height: 24}} />
      </ScreenScroll>
      <SaveToast scope="search" />
      <SideSheet open={s.sheet} variant="modal" headline="Filters" onDismiss={() => set({sheet: false})}
        actions={<><Button variant="text" size="m" onPress={reset}>Clear all</Button><Button variant="filled" size="m" onPress={() => set({sheet: false})}>{`Show ${homes.plural(shown.length, 'home')}`}</Button></>}>
        <View style={{gap: 16, padding: 4}}>
          <Select label="Home type" value={s.type} placeholder="Any type" options={[{label: 'Any type', value: ''}, ...TYPES.map((t) => ({label: t, value: t}))]} onChange={(v) => set({type: v})} />
          <RangeSlider min={PRICE_MIN} max={PRICE_MAX} step={25000} minGap={25000} value={s.price} format={fmt} labels={['Lowest price', 'Highest price']} onChange={(v) => set({price: v})} />
          <Txt t="labelLarge">{`Bedrooms: ${s.minBeds ? `${s.minBeds} or more` : 'any'}`}</Txt>
          <Slider min={0} max={5} step={1} value={s.minBeds} onValueChange={(v) => set({minBeds: v})} />
          <Txt t="labelLarge">Features</Txt>
          <Row>{ALL_FEATURES.map((f) => <Chip key={f} variant="filter" label={f} selected={s.features.includes(f)} onPress={() => set({features: s.features.includes(f) ? s.features.filter((x) => x !== f) : [...s.features, f]})} />)}</Row>
        </View>
      </SideSheet>
    </View>
  );
}
