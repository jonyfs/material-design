import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Chip} from '../../../components/collections/Chip';
import {SearchBar} from '../../../components/expressive/SearchBar';
import {Carousel} from '../../../components/expressive/Carousel';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {Calendar} from '../../../components/expressive/Calendar';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, fixtures as f} from '../../_shared';
import {CATS, calendarEvents, events, logic, when} from '../data';
import type {GateState} from '../state';

export function Explore() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<GateState>();
  const list = logic.filterEvents(events, s.q, s.cat);
  const open = (id: string) => { set({selected: id, cart: {}, promo: null, promoText: '', promoError: null}); nav.select('event'); };
  return (
    <ScreenScroll maxWidth={900}>
      <SearchBar value={s.q} placeholder="Search events" accessibilityLabel="Search events" onChangeText={(q) => set({q})} />
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        {CATS.map((c) => <Chip key={c} variant="filter" label={c} selected={s.cat === c} onPress={() => set({cat: s.cat === c ? null : c})} />)}
      </View>
      <SectionTitle>Featured</SectionTitle>
      <Carousel variant="hero" label="Featured events" onSelect={(_, i) => open(events[i].id)}
        items={events.slice(0, 4).map((e) => ({key: e.id, label: e.title, supporting: when(e), media: <Placeholder seed={e.id} height={200} radius={0} />}))} />
      <SegmentedButton accessibilityLabel="Events view" segments={[{key: 'list', label: 'List', icon: 'list'}, {key: 'cal', label: 'Calendar', icon: 'calendar_month'}]} selected={[s.view]} onChange={(k) => k[0] && set({view: k[0] as 'list' | 'cal'})} />
      {s.view === 'list' ? (
        list.length ? (
          <SegmentedList items={list.map((e) => ({headline: e.title, supporting: `${e.cat} · ${when(e)} · ${e.venue}`}))} onSelect={(i) => open(list[i].id)} />
        ) : (
          <EmptyState variant="noResults" headline="No events found" body="Try another search or clear the category." action={{label: 'Clear filters', onPress: () => set({q: '', cat: null})}} />
        )
      ) : (
        <Calendar accessibilityLabel="Event calendar" readOnly sidebar={false} height={460} defaultView="month" defaultDate={f.daysFromAnchor(0).toISOString().slice(0, 10)} locale="en-US" timeZone="UTC"
          events={calendarEvents.filter((c) => list.some((e) => e.id === c.id))} onEventClick={(o) => open(String(o.id))} />
      )}
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>All events, venues and prices are invented for this demo.</Text>
    </ScreenScroll>
  );
}
