import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {IconButton} from '../../../components/buttons/IconButton';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {List, ListItem} from '../../../components/collections/List';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Dialog} from '../../../components/collections/Dialog';
import {Switch} from '../../../components/forms/Switch';
import {ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {L, ROOMS, useDevices, type S} from '../data';
import {Deco, WithOverlay} from '../../_shared';

export function Devices() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const devices = useDevices();
  const [s, set] = useAppState<S>();
  const shown = devices.filter((d) => s.room === 'All' || d.room === s.room);
  const live = devices.filter((d) => d.on).reduce((a, d) => a + d.watts, 0);
  const flip = (id: string, name: string, v: boolean) => set({on: {...s.on, [id]: v}, undo: v ? null : {id, name}});
  return (
    <WithOverlay overlay={
      <Dialog open={s.confirmOff === 'all'} headline="Switch all devices off?" onDismiss={() => set({confirmOff: null})}
        actions={<>
          <Button variant="text" size="m" onPress={() => set({confirmOff: null})}>Cancel</Button>
          <Button variant="filled" size="m" onPress={() => set({on: Object.fromEntries(L.DEVICES.map((d) => [d.id, false])), confirmOff: null, undo: null})}>Switch off</Button>
        </>}>
        Every connected device stops drawing power until you switch it back on.
      </Dialog>
    }>
    <ScreenScroll>
      <Card variant="filled" style={{padding: 16, gap: 4}}>
        <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>Connected load</Text>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{(live / 1000).toFixed(1)} kW if everything runs</Text>
        <View style={{flexDirection: 'row', gap: 8, marginTop: 8}}>
          <Button variant="tonal" size="m" disabled={devices.every((d) => !d.on)} onPress={() => set({confirmOff: 'all'})}>Switch all off</Button>
          <Button variant="text" size="m" disabled={devices.every((d) => d.on)} onPress={() => set({on: Object.fromEntries(L.DEVICES.map((d) => [d.id, true])), undo: null})}>Switch all on</Button>
        </View>
      </Card>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {ROOMS.map((r) => <Chip key={r} variant="filter" label={r} selected={s.room === r} onPress={() => set({room: r})} />)}
      </View>
      <Card variant="outlined">
        <List>
          {shown.map((d) => (
            <ListItem key={d.id} headline={d.name} supporting={`${d.room} · ${d.watts} W · ${d.on ? 'On' : 'Off'}`}
              leading={<Deco><Icon name={d.category === 'Lighting' ? 'lightbulb' : d.category === 'Heating' ? 'mode_heat' : d.category === 'Cooling' ? 'ac_unit' : d.category === 'Electronics' ? 'tv' : 'local_laundry_service'} /></Deco>}
              trailing={<View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}><Switch value={d.on} accessibilityLabel={`${d.name} power`} onValueChange={(v) => flip(d.id, d.name, v)} /><IconButton size={48} icon={<Icon name="chevron_right" />} accessibilityLabel={`Open ${d.name}`} onPress={() => nav.push({screen: 'device', params: {id: d.id}, title: d.name})} /></View>} />
          ))}
        </List>
      </Card>
      <Snackbar inline open={!!s.undo} action={{label: 'Undo', onPress: () => s.undo && set({on: {...s.on, [s.undo.id]: true}, undo: null})}} onDismiss={() => set({undo: null})}>
        {s.undo ? `${s.undo.name} switched off` : ''}
      </Snackbar>

    </ScreenScroll>
    </WithOverlay>
  );
}
