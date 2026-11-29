import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Banner} from '../../../components/collections/Banner';
import {Chip} from '../../../components/collections/Chip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {Pagination} from '../../../components/navigation/Pagination';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {Menu} from '../../../components/navigation/Menu';
import {Button} from '../../../components/buttons/Button';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Timeline} from '../../../components/collections/Timeline';
import {TimelineChart} from '../../../components/charts/TimelineChart';
import {Snackbar} from '../../../components/collections/Snackbar';
import {ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {Grid} from '../../energy/ui';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {L, PAGE_SIZE, hubName, effStatus, mins, type S, type Shipment} from '../data';

export function Shipments() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const list = L.filterShipments(L.SHIPMENTS.filter((x) => !s.archived.includes(x.id)).map((x) => ({...x, status: effStatus(x, s.delivered)})), {status: s.status, query: s.query});
  const pg = L.paginate(list, s.page, PAGE_SIZE) as {rows: Shipment[]; pageCount: number; page: number};
  return (
    <ScreenScroll maxWidth={800}>
      <Autocomplete label="Search shipments" variant="outlined" freeSolo value={s.query} minChars={1} emptyText="No shipment matches" onChangeText={(t) => set({query: t, page: 1})}
        options={L.SHIPMENTS.map((x) => ({label: x.id, value: x.id, supporting: `${hubName(x.from)} to ${hubName(x.to)}`}))} onSelect={(o) => nav.push({screen: 'shipment', params: {id: o.value}, title: o.value})} />
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {['All', ...L.STATUSES].map((st) => <Chip key={st} variant="filter" label={st} selected={s.status === st} onPress={() => set({status: st, page: 1})} />)}
      </View>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${list.length} shipments`}</Text>
      {pg.rows.length === 0 ? (
        <EmptyState variant="noResults" headline="No shipments found" body="Clear the search or pick another status." action={{label: 'Clear filters', onPress: () => set({query: '', status: 'All', page: 1})}} />
      ) : (
        <SegmentedList items={pg.rows.map((x) => ({headline: `${x.id}, ${hubName(x.from)} to ${hubName(x.to)}`, supporting: `${x.status} · ${x.courier.name}${x.problem ? ` · ${x.problem}` : ''}`}))}
          onSelect={(i) => nav.push({screen: 'shipment', params: {id: pg.rows[i].id}, title: pg.rows[i].id})} />
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} onChange={(p) => set({page: p})} />
    </ScreenScroll>
  );
}

export function ShipmentDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const x = L.SHIPMENTS.find((a) => a.id === route.params?.id) ?? L.SHIPMENTS[0];
  const status = effStatus(x, s.delivered);
  const speed = 55;
  const eta = L.etaMinutes(x.km, speed, x.delayMin);
  const legs = x.route.path.map((id, i) => ({key: id, title: hubName(id), time: i === 0 ? 'Origin' : i === x.route.path.length - 1 ? 'Destination' : `Stop ${i}`,
    status: (status === 'Delivered' || i / (x.route.path.length - 1) <= x.progress - 0.001 ? 'done' : i / (x.route.path.length - 1) <= x.progress + 0.34 ? 'current' : 'upcoming') as 'done' | 'current' | 'upcoming'}));
  const [menu, setMenu] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);
  return (
    <ScreenScroll maxWidth={640}>
      <Breadcrumbs items={[{label: 'Shipments', onPress: () => nav.back()}, {label: x.id}]} />
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{`${hubName(x.from)} to ${hubName(x.to)}`}</Text>
      <Grid minItem={120}>
        <DataReadout label="Status" value={status} size="sm" accent={x.problem ? 'error' : 'primary'} />
        <DataReadout label="Distance" value={x.km} unit="km" size="sm" accent="secondary" />
        <DataReadout label="Trip time" value={mins(eta)} size="sm" accent="tertiary" />
      </Grid>
      <LinearProgress value={status === 'Delivered' ? 1 : x.progress} accessibilityLabel="Route progress" />
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" onPress={() => setMenu(!menu)}>More actions</Button>
        <Button variant="text" size="m" onPress={() => { set({from: x.from, to: x.to}); nav.select('map'); }}>Show on map</Button>
      </View>
      <Menu open={menu} accessibilityLabel="Shipment actions" onDismiss={() => setMenu(false)}
        options={[{key: 'delivered', label: 'Mark as delivered', disabled: status === 'Delivered'}, {key: 'call', label: `Call ${x.courier.first}`}, {key: 'divider', label: 'Report a problem', divider: true}]}
        onSelect={(k) => { setMenu(false); if (k === 'delivered') set({delivered: [...s.delivered, x.id]}); setNote(k === 'delivered' ? `${x.id} marked as delivered` : k === 'call' ? `Calling ${x.courier.name} (demo)` : 'Opening the exceptions list'); if (k === 'divider') nav.select('exceptions'); }} />
      <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>Route</Text>
      <Timeline events={legs} />
      <TimelineChart events={x.route.path.map((id, i) => ({label: hubName(id), at: i, kind: i === 0 || i === x.route.path.length - 1 ? 'milestone' : 'note'}))} min={0} max={x.route.path.length - 1} height={110}
        title="Stops along the route" accessibilityLabel={`Route with ${x.route.path.length} stops from ${hubName(x.from)} to ${hubName(x.to)}`} />
      <Snackbar inline open={!!note} onDismiss={() => setNote(null)}>{note ?? ''}</Snackbar>
    </ScreenScroll>
  );
}
