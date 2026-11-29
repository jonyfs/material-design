import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Switch} from '../../../components/forms/Switch';
import {LineChart} from '../../../components/charts/LineChart';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {Select} from '../../../components/forms/Select';
import {Card} from '../../../components/core/Card';
import {ScreenScroll, useAppState, fixtures as f, type Route} from '../../_shared';
import {Grid} from '../ui';
import {L, HOURS, useDevices, type S} from '../data';

export function DeviceDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const devices = useDevices();
  const [s, set] = useAppState<S>();
  const d = devices.find((x) => x.id === route.params?.id) ?? devices[0];
  const hourly = L.hourlyKwh([d], 0);
  const kwh = L.r2(L.sum(hourly));
  return (
    <ScreenScroll maxWidth={560}>
      <Card variant="filled" style={{padding: 16, gap: 8}}>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
          <View style={{flexShrink: 1}}>
            <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{d.name}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{d.room} · {d.category}</Text>
          </View>
          <Switch value={d.on} accessibilityLabel={`${d.name} power`} onValueChange={(v) => set({on: {...s.on, [d.id]: v}, undo: v ? null : {id: d.id, name: d.name}})} />
        </View>
      </Card>
      <Grid minItem={120}>
        <DataReadout label="Rated power" value={d.watts} unit="W" size="sm" />
        <DataReadout label="Today" value={kwh.toFixed(2)} unit="kWh" size="sm" accent="secondary" />
        <DataReadout label="Cost today" value={f.money(L.costOf(hourly, s.plan))} size="sm" accent="tertiary" />
      </Grid>
      <LineChart series={[{label: d.name, data: hourly}]} labels={HOURS} height={160} area title={`${d.name}, hourly energy today`}
        accessibilityLabel={`${d.name} hourly energy today, ${kwh} kWh in total`} />
      <Select label="Move to room" value={d.room} options={Array.from(new Set(L.DEVICES.map((x) => x.room))).map((r) => ({label: r, value: r}))}
        onChange={(v) => set({rooms: {...s.rooms, [d.id]: v}})} supporting="The device moves to this room in the Devices list." />
    </ScreenScroll>
  );
}
