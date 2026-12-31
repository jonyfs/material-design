import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Snackbar} from '../../../components/collections/Snackbar';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Menu} from '../../../components/navigation/Menu';
import {ScatterChart} from '../../../components/charts/ScatterChart';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {Grid, ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {Panel} from '../../_shared';
import {L, VEHICLES, hubName, type S, type Vehicle} from '../data';

export function Fleet() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const [note, setNote] = React.useState<string | null>(null);
  const statusOf = (v: Vehicle) => s.vehicles[v.id] ?? v.status;
  const list = VEHICLES.filter((v) => s.fleetFilter === 'All' || statusOf(v) === s.fleetFilter);
  const act = (v: Vehicle, key: string) => {
    set({menu: null});
    if (key === 'assign') { const held = L.heldShipment(s.assigned, v.id, s.delivered); if (held) { setNote(`${v.name} already holds ${held}. Deliver it first.`); return; } const next = L.nextPending(L.SHIPMENTS, Object.values(s.assigned), s.delivered); if (next) { set({assigned: {...s.assigned, [v.id]: next.id}, vehicles: {...s.vehicles, [v.id]: 'Moving'}}); setNote(`${next.id} assigned to ${v.name}`); } else setNote('No pending shipments left'); }
    if (key === 'idle') { set({vehicles: {...s.vehicles, [v.id]: 'Idle'}}); setNote(`${v.name} is idle`); }
    if (key === 'service') { const out = statusOf(v) === 'Out of service'; set({vehicles: {...s.vehicles, [v.id]: out ? 'Idle' : 'Out of service'}}); setNote(`${v.name} ${out ? 'is back in service' : 'is out of service'}`); }
  };
  return (
    <ScreenScroll maxWidth={900}>
      <SegmentedButton accessibilityLabel="Fleet status" segments={[{key: 'All', label: 'All'}, {key: 'Moving', label: 'Moving'}, {key: 'Idle', label: 'Idle'}, {key: 'Out of service', label: 'Out'}]} selected={[s.fleetFilter]} onChange={(k) => k[0] && set({fleetFilter: k[0] as S['fleetFilter']})} />
      <Panel title="Load and delay" summary="Each point is a van: load across, minutes late up.">
        <ScatterChart series={[{label: 'Vans', points: VEHICLES.map((v) => ({x: v.load, y: v.delay, label: v.name}))}]} height={190} title="Van load versus delay" accessibilityLabel={`Load versus delay for ${VEHICLES.length} vans`} />
      </Panel>
      <Grid minItem={260}>
        {list.map((v) => (
          <Card key={v.id} variant="outlined" style={{padding: 16, gap: 8}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{v.name}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${v.driver.name} · at ${hubName(v.at)}`}</Text>
            <LinearProgress value={v.load / 100} accessibilityLabel={`${v.name} load ${v.load} percent`} />
            <View style={{flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
              <Chip variant="filter" label={statusOf(v)} selected={s.fleetFilter === statusOf(v)} onPress={() => set({fleetFilter: s.fleetFilter === statusOf(v) ? 'All' : statusOf(v)})} />
              <Button variant="text" size="m" onPress={() => nav.push({screen: 'vehicle', params: {id: v.id}, title: v.name})}>{`Open ${v.name}`}</Button>
              <Button variant="text" size="m" onPress={() => set({menu: s.menu === v.id ? null : v.id})}>{`Actions for ${v.name}`}</Button>
            </View>
            <Menu open={s.menu === v.id} accessibilityLabel={`${v.name} actions`} onDismiss={() => set({menu: null})}
              options={[{key: 'assign', label: 'Assign next shipment', disabled: statusOf(v) === 'Out of service'}, {key: 'idle', label: 'Send to idle', disabled: statusOf(v) !== 'Moving'}, {key: 'service', label: statusOf(v) === 'Out of service' ? 'Return to service' : 'Mark out of service', divider: true}]}
              onSelect={(k) => act(v, k)} />
          </Card>
        ))}
      </Grid>
      <Snackbar inline open={!!note} onDismiss={() => setNote(null)}>{note ?? ''}</Snackbar>
    </ScreenScroll>
  );
}

export function VehicleDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s] = useAppState<S>();
  const v = VEHICLES.find((x) => x.id === route.params?.id) ?? VEHICLES[0];
  const mine = L.SHIPMENTS.filter((x) => x.vehicle === v.id);
  const assigned = s.assigned[v.id] ? L.SHIPMENTS.find((x) => x.id === s.assigned[v.id]) : undefined;
  const all = assigned ? [assigned, ...mine] : mine;
  return (
    <ScreenScroll maxWidth={560}>
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{v.name}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${v.driver.name} · ${s.vehicles[v.id] ?? v.status}`}</Text>
      <Grid minItem={120}>
        <DataReadout label="Load" value={v.load} unit="%" size="sm" />
        <DataReadout label="Late by" value={v.delay} unit="min" size="sm" accent={v.delay > 30 ? 'error' : 'secondary'} />
        <DataReadout label="Shipments" value={all.length} size="sm" accent="tertiary" />
      </Grid>
      {all.map((x) => <Button key={x.id} variant="outlined" size="m" onPress={() => nav.push({screen: 'shipment', params: {id: x.id}, title: x.id})}>{`${x.id} to ${hubName(x.to)}`}</Button>)}
    </ScreenScroll>
  );
}
