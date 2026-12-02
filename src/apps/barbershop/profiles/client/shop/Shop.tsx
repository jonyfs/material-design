import React from 'react';
import {View, Text, FlatList} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Tabs} from '../../../../../components/navigation/Tabs';
import {Rating} from '../../../../../components/forms/Rating';
import {Divider} from '../../../../../components/core/Divider';
import {Icon} from '../../../../../components/core/Icon';
import type {Route} from '../../../../_shared';
import {useSuite} from '../../../features/suite/suite';
import {Hero, Tonal, BarberAvatar, Num} from '../../../features/ui/ui';
import {useIdentity} from '../../../tenants/theme';
import {money, minutesLabel, personName, duration} from '../../../features/ui/fmt';
import type {Row} from '../../../features/engine/generate';

const TABS = [{key: 'services', label: 'Services'}, {key: 'team', label: 'Team'}, {key: 'reviews', label: 'Reviews'}, {key: 'info', label: 'Info'}];
type Item = {key: string; node: React.ReactNode};
/** The opening intervals of a business-hours row, read from the loosely typed row without a cast. */
function intervalsOf(row: Row | undefined): {startMin: number; endMin: number}[] {
  const raw = row?.intervals;
  if (!Array.isArray(raw)) return [];
  const out: {startMin: number; endMin: number}[] = [];
  for (const iv of raw) if (typeof iv === 'object' && iv !== null && 'startMin' in iv && 'endMin' in iv && typeof iv.startMin === 'number' && typeof iv.endMin === 'number') out.push({startMin: iv.startMin, endMin: iv.endMin});
  return out;
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Review row. Memoised so a long list only repaints rows that changed. */
const ReviewRow = React.memo(function ReviewRow({r}: {r: Row}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{paddingVertical: 12, gap: 4}}>
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
        <Text style={[typescale.titleSmall, {color: colors.onSurface, flexShrink: 1}]}>{String(r.publicName)}</Text>
        <Rating value={Number(r.rating)} readOnly size={18} label={`${r.rating} out of 5`} />
      </View>
      {r.comment ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{String(r.comment)}</Text> : null}
    </View>
  );
});

/** The shop page: generated cover, tabs, and a virtualised list (hundreds of reviews). Opened from Home. */
export function ShopPage({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const id = useIdentity();
  const [tab, setTab] = React.useState(TABS.some((t) => t.key === route.params?.tab) ? String(route.params?.tab) : 'services');
  const reviews = React.useMemo(() => [...s.ds.reviews].sort((a, b) => Number(b.createdAt) - Number(a.createdAt)), [s.ds]);
  const avg = reviews.length ? reviews.reduce((a, r) => a + Number(r.rating), 0) / reviews.length : 0;
  const hours = React.useMemo(() => [1, 2, 3, 4, 5, 6, 0].map((wd) => {
    const ivs = intervalsOf(s.ds.businessHours.find((h) => h.weekday === wd));
    return {wd, text: ivs.length ? `${minutesLabel(ivs[0].startMin)} to ${minutesLabel(ivs[ivs.length - 1].endMin)}` : 'Closed'};
  }), [s.ds]);
  const header = (
    <View style={{gap: 12, paddingBottom: 8}}>
      <Hero minHeight={170}>
        <Text accessibilityRole="header" style={[typescale.headlineMedium, {color: colors.onPrimaryContainer}]}>{id.name}</Text>
        <Text style={[typescale.bodyLarge, {color: colors.onPrimaryContainer}]}>{`${id.tagline}. ${id.city}.`}</Text>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Rating value={Math.round(avg)} readOnly size={20} label={`Average ${avg.toFixed(1)} out of 5`} />
          <Text style={[typescale.labelLarge, {color: colors.onPrimaryContainer}]}>{`${avg.toFixed(1)} from ${reviews.length} reviews`}</Text>
        </View>
      </Hero>
      <Tabs variant="secondary" tabs={TABS} activeKey={tab} onChange={setTab} />
    </View>
  );
  const data: Item[] = React.useMemo(() => {
    if (tab === 'services') return s.ds.services.filter((x) => x.active).map((x) => ({key: x.id, node: (
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8}}>
        <View style={{flex: 1}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{x.name}</Text>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{duration(x.durationMin)}</Text>
        </View>
        <Num style={[typescale.titleMedium, {color: colors.onSurface}]}>{money(x.priceCents, s.currency)}</Num>
      </View>
    )}));
    if (tab === 'team') return s.barbers.map((b) => ({key: b.id, node: (
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, paddingVertical: 8}}>
        <BarberAvatar member={b} name={personName(s.ds, b.personId)} size={48} />
        <View style={{flex: 1}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{personName(s.ds, b.personId)}</Text>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{b.roles.includes('owner') ? 'Owner and barber' : 'Barber'}</Text>
        </View>
      </View>
    )}));
    if (tab === 'info') return [
      ...hours.map((h) => ({key: `h${h.wd}`, node: (
        <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, minHeight: 40, alignItems: 'center'}}>
          <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{DAYS[h.wd]}</Text>
          <Num style={[typescale.bodyLarge, {color: h.text === 'Closed' ? colors.onSurfaceVariant : colors.onSurface}]}>{h.text}</Num>
        </View>
      )})),
      {key: 'policy', node: (
        <View style={{flexDirection: 'row', gap: 12, paddingVertical: 16}}>
          <Icon name="event_busy" />
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, flex: 1}]}>{`Free cancellation up to ${s.ds.cancellationPolicies[s.ds.cancellationPolicies.length - 1].freeCancelHours} hours before the visit.`}</Text>
        </View>
      )},
    ];
    return reviews.map((r) => ({key: r.id, node: <ReviewRow r={r} />}));
  }, [tab, s, colors, typescale, hours, reviews]);
  return (
    <FlatList
      data={data}
      keyExtractor={(i) => i.key}
      ListHeaderComponent={header}
      ListEmptyComponent={<Tonal><Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Nothing to show here yet.</Text></Tonal>}
      renderItem={({item}) => <View>{item.node}</View>}
      ItemSeparatorComponent={Divider}
      initialNumToRender={12}
      windowSize={7}
      removeClippedSubviews
      contentContainerStyle={{padding: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}
      style={{flex: 1}}
      accessibilityLabel={`${id.name}, ${TABS.find((t) => t.key === tab)?.label}`}
    />
  );
}
