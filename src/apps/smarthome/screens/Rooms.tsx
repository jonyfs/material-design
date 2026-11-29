import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {IconButton} from '../../../components/buttons/IconButton';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Card} from '../../../components/core/Card';
import {Banner} from '../../../components/collections/Banner';
import {List, ListItem} from '../../../components/collections/List';
import {Slider} from '../../../components/forms/Slider';
import {ColorSwatchPicker} from '../../../components/forms/ColorSwatchPicker';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {GlassSurface} from '../../../components/futurist/GlassSurface';
import {NeonCard} from '../../../components/futurist/NeonCard';
import {ChamferPanel} from '../../../components/futurist/ChamferPanel';
import {VariableHeading} from '../../../components/futurist/VariableHeading';
import {Grid, ScreenScroll, SectionTitle, useAppNav, useAppState, type Route} from '../../_shared';
import {L, KIND_ICON, DEVICE_BY_ID, stateText, SWATCHES, type S, type Dev} from '../data';
import {ShapeIcon, PowerSwitch, Deco, useDeviceSetter} from '../ui';

const ROOM_ICON: Record<string, string> = {'Living room': 'weekend', Kitchen: 'kitchen', Bedroom: 'bed', Hallway: 'door_front'};

export function Rooms() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const setDev = useDeviceSetter();
  const lightsOn = L.DEVICE_LIST.filter((d) => d.kind === 'light' && s.devices[d.id].on).length;
  const thermo = s.devices.thermo;
  return (
    <ScreenScroll>
      {s.arm === 'off' ? <Banner tone="warning" title="Security is off" actions={[{label: 'Arm now', onPress: () => nav.select('security')}]}>No sensor will alert you until you arm the system.</Banner> : null}
      <GlassSurface float intensity={40} style={{padding: 16, gap: 12}}>
        <VariableHeading trigger="press" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Good morning</VariableHeading>
        <Grid minItem={110}>
          <DataReadout label="Lights on" value={lightsOn} size="sm" />
          <DataReadout label="Indoor" value={thermo.temp} unit="C" size="sm" accent="secondary" />
          <DataReadout label="Door" value={s.devices.door.locked ? 'Locked' : 'Unlocked'} size="sm" accent={s.devices.door.locked ? 'primary' : 'error'} />
        </Grid>
      </GlassSurface>
      <ChamferPanel size="md" edge style={{padding: 16, gap: 8}}>
        <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>{`Thermostat target ${thermo.temp} degrees`}</Text>
        <Slider value={thermo.temp} min={16} max={28} step={1} accessibilityLabel="Thermostat target in degrees" onValueChange={(v) => setDev('thermo', {temp: v})} />
      </ChamferPanel>
      <SectionTitle>Rooms</SectionTitle>
      <Grid minItem={240}>
        {L.ROOMS.map((r) => {
          const sum = L.roomSummary(s.devices, r);
          return (
            <NeonCard key={r} accent="secondary" style={{padding: 16, gap: 8}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                <ShapeIcon icon={ROOM_ICON[r]} shape={r === 'Kitchen' ? 'clover8' : r === 'Bedroom' ? 'burst' : 'cookie4'} />
                <View style={{flexShrink: 1}}>
                  <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{r}</Text>
                  <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${sum.on} of ${sum.total} active`}</Text>
                </View>
              </View>
              <Button variant="tonal" size="m" onPress={() => nav.push({screen: 'room', params: {room: r}, title: r})}>{`Open ${r}`}</Button>
            </NeonCard>
          );
        })}
      </Grid>
    </ScreenScroll>
  );
}

export function RoomDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const room = String(route.params?.room ?? 'Living room');
  const [devices] = useAppState<S, Record<string, Dev>>((s) => s.devices);
  const list = L.DEVICE_LIST.filter((d) => d.room === room);
  return (
    <ScreenScroll maxWidth={560}>
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{room}</Text>
      <Card variant="outlined">
        <List>
          {list.map((d) => (
            <ListItem key={d.id} headline={d.name} supporting={stateText(d.kind, devices[d.id])} leading={<Deco><ShapeIcon icon={KIND_ICON[d.kind]} size={40} /></Deco>}
              trailing={<View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}><PowerSwitch id={d.id} /><IconButton size={48} icon={<Icon name="chevron_right" />} accessibilityLabel={`Open ${d.name}`} onPress={() => nav.push({screen: 'device', params: {id: d.id}, title: d.name})} /></View>} />
          ))}
        </List>
      </Card>
    </ScreenScroll>
  );
}

export function DeviceDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const id = String(route.params?.id ?? 'lamp');
  const meta = DEVICE_BY_ID[id];
  const [d] = useAppState<S, Dev>((s) => s.devices[id]);
  const setDev = useDeviceSetter();
  return (
    <ScreenScroll maxWidth={560}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <ShapeIcon icon={KIND_ICON[meta.kind]} />
        <View style={{flex: 1}}>
          <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{meta.name}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${meta.room} · ${stateText(meta.kind, d)}`}</Text>
        </View>
        <PowerSwitch id={id} />
      </View>
      {meta.kind === 'light' || meta.kind === 'fan' || meta.kind === 'blinds' ? (
        <>
          <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{meta.kind === 'blinds' ? `Opening ${d.level} percent` : `Level ${d.level} percent`}</Text>
          <Slider value={d.level} min={0} max={100} step={5} accessibilityLabel={`${meta.name} level`} onValueChange={(v) => setDev(id, {level: v, on: v > 0})} />
        </>
      ) : null}
      {meta.kind === 'thermostat' ? <Slider value={d.temp} min={16} max={28} step={1} accessibilityLabel="Target temperature" onValueChange={(v) => setDev(id, {temp: v})} /> : null}
      {meta.kind === 'light' ? <><View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}><View {...({'aria-hidden': true} as object)} style={{width: 48, height: 48, borderRadius: 24, backgroundColor: d.on ? d.color : colors.surfaceContainerHighest, borderWidth: 1, borderColor: colors.outline}} /><Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{d.on ? `Light colour: ${(SWATCHES.find((w) => w.value === d.color) ?? SWATCHES[0]).name}` : 'Light is off'}</Text></View>
      <ColorSwatchPicker label="Light colour" swatches={SWATCHES} value={d.color} onChange={(v) => setDev(id, {color: v})} /></> : null}
    </ScreenScroll>
  );
}
