import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Banner} from '../../../components/collections/Banner';
import {Accordion} from '../../../components/collections/Accordion';
import {Tooltip} from '../../../components/collections/Tooltip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Rating} from '../../../components/forms/Rating';
import {Select} from '../../../components/forms/Select';
import {Carousel} from '../../../components/expressive/Carousel';
import {ScreenScroll, Placeholder, useAppNav, useAppState, countLabel} from '../../_shared';
import {Txt, Row} from '../kit';
import {SaveButton, SaveToast} from '../parts';
import {homes, listings, listingOf, type HomesState} from '../data';

const PHOTOS = ['Front', 'Living room', 'Garden'];

export function ListingScreen() {
  const nav = useAppNav();
  const [s, set] = useAppState<HomesState, HomesState>();
  const l = listingOf(s.current);
  const [photo, setPhoto] = React.useState(0);
  const picker = <Select label="Viewing" value={s.current ?? ''} placeholder="Choose a home" options={listings.map((x) => ({label: `${x.title}, ${homes.formatMoney(x.price)}`, value: x.id}))} onChange={(v) => set({current: v})} />;
  if (!l) return <ScreenScroll>{picker}<EmptyState variant="empty" icon="home" headline="No home selected" body="Open a home from Search or Saved." action={{label: 'Go to search', onPress: () => nav.select('search')}} /></ScreenScroll>;
  const monthly = homes.monthlyPayment(l.price - homes.downPayment(l.price, s.mort.down), s.mort.rate, s.mort.years);
  const mine = s.tours.filter((t) => t.listingId === l.id);
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={800}>
        {picker}
        <Carousel label={`Photos of ${l.title}`} variant="hero" items={PHOTOS.map((name, i) => ({key: `${l.id}-${i}`, label: name, media: <Placeholder seed={`${l.id}-${i}`} height={180} />}))} onSelect={(_, i) => setPhoto(i)} />
        <Txt t="bodySmall" c="onSurfaceVariant">{`Photo ${photo + 1} of ${PHOTOS.length}: ${PHOTOS[photo]}. Choose a photo above to switch.`}</Txt>
        <Row gap={12}>
          <View style={{flex: 1, minWidth: 200}}>
            <Txt t="headlineSmall" role="header">{l.title}</Txt>
            <Txt c="onSurfaceVariant">{l.address}</Txt>
          </View>
          <SaveButton id={l.id} scope="listing" />
        </Row>
        <Txt t="displaySmall" c="primary">{homes.formatMoney(l.price)}</Txt>
        <Txt>{`${countLabel(l.beds, 'bedroom')} · ${countLabel(l.baths, 'bathroom')} · ${l.sqft.toLocaleString('en-US')} sq ft · built ${l.year}`}</Txt>
        <Row gap={4}>
          <Txt c="onSurfaceVariant">{`${homes.formatMoney(homes.pricePerSqft(l.price, l.sqft) * 100)} per sq ft`}</Txt>
          <IconButton icon={<Icon name="info" />} accessibilityLabel="What is price per sq ft?" onPress={() => set({tip: !s.tip})} />
        </Row>
        <Tooltip open={s.tip} variant="rich" subhead="Price per sq ft" onDismiss={() => set({tip: false})} actions={[{label: 'Got it', onPress: () => set({tip: false})}]}>
          The asking price divided by the interior area. Use it to compare homes of different sizes.
        </Tooltip>
        <Row gap={12}><Txt t="labelLarge">Neighbourhood</Txt><Rating readOnly label="Neighbourhood rating" value={l.rating} /></Row>
        {s.applied[l.id] ? <Banner tone="success" title="Application sent">The agent will contact you. Demo only: nothing is transmitted.</Banner> : null}
        <Row>
          <Button variant="filled" size="m" icon={<Icon name="event" />} onPress={() => nav.push({screen: 'tour', params: {id: l.id}, title: 'Book a tour'})}>Book a tour</Button>
          <Button variant="tonal" size="m" disabled={!!s.applied[l.id]} onPress={() => nav.push({screen: 'apply', params: {id: l.id}, title: 'Apply'})}>{s.applied[l.id] ? 'Applied' : 'Apply'}</Button>
          <Button variant="outlined" size="m" onPress={() => { set({mort: {...s.mort, price: String(l.price / 100)}}); nav.select('mortgage'); }}>Estimate payment</Button>
        </Row>
        <Accordion multiple defaultOpen={['costs']} items={[
          {key: 'costs', title: 'Monthly cost', supporting: monthly === null ? 'Check the calculator inputs' : `${homes.formatMoney(monthly + l.hoa)} with fees`, content: (
            <View style={{gap: 4, paddingBottom: 8}}>
              <Txt>{monthly === null ? 'The mortgage inputs are not valid.' : `Mortgage ${homes.formatMoney(monthly)} at ${s.mort.rate}% over ${s.mort.years} years with ${s.mort.down}% down.`}</Txt>
              <Txt c="onSurfaceVariant">{l.hoa ? `Community fee ${homes.formatMoney(l.hoa)} per month.` : 'No community fee.'}</Txt>
            </View>) },
          {key: 'features', title: 'Features', content: <Txt>{l.features.length ? l.features.join(', ') : 'No extra features listed.'}</Txt>},
          {key: 'tours', title: `Your tours (${mine.length})`, content: <Txt>{mine.length ? mine.map((t) => `${t.day < 0 ? 'Visited' : 'Booked'} ${homes.formatMinutes(t.start)}`).join(', ') : 'No tours yet.'}</Txt>},
        ]} />
        <View style={{height: 32}} />
      </ScreenScroll>
      <SaveToast scope="listing" />
    </View>
  );
}
