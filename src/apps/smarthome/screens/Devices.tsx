import React from 'react';
import {View} from '../../../rn';
import {IconButton} from '../../../components/buttons/IconButton';
import {Icon} from '../../../components/core/Icon';
import {Card} from '../../../components/core/Card';
import {Chip} from '../../../components/collections/Chip';
import {List, ListItem} from '../../../components/collections/List';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {L, KINDS, KIND_LABEL, KIND_ICON, stateText, type S, type Dev} from '../data';
import {PowerSwitch, ShapeIcon, Deco} from '../ui';

export function Devices() {
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const [devices] = useAppState<S, Record<string, Dev>>((x) => x.devices);
  const list = L.DEVICE_LIST.filter((d) => s.kind === 'All' || d.kind === s.kind);
  return (
    <ScreenScroll maxWidth={720}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {KINDS.map((k) => <Chip key={k} variant="filter" label={KIND_LABEL[k]} selected={s.kind === k} onPress={() => set({kind: k})} />)}
      </View>
      {list.length === 0 ? <EmptyState compact variant="noResults" headline="No devices of this kind" action={{label: 'Show all', onPress: () => set({kind: 'All'})}} /> : (
        <Card variant="outlined">
          <List>
            {list.map((d) => (
              <ListItem key={d.id} headline={d.name} supporting={`${d.room} · ${stateText(d.kind, devices[d.id])}`} leading={<Deco><ShapeIcon icon={KIND_ICON[d.kind]} size={40} /></Deco>}
                trailing={<View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}><PowerSwitch id={d.id} /><IconButton size={48} icon={<Icon name="chevron_right" />} accessibilityLabel={`Open ${d.name}`} onPress={() => nav.push({screen: 'device', params: {id: d.id}, title: d.name})} /></View>} />
            ))}
          </List>
        </Card>
      )}
    </ScreenScroll>
  );
}
