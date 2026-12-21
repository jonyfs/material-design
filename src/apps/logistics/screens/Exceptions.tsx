import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Snackbar} from '../../../components/collections/Snackbar';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {ScreenScroll, useAppNav, useAppState, countLabel} from '../../_shared';
import {L, hubName, type S} from '../data';

export function Exceptions() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const open = L.exceptionsOf(L.SHIPMENTS.filter((x) => !s.resolved.includes(x.id) && !s.delivered.includes(x.id)));
  const resolve = (id: string) => set({resolved: [...s.resolved, id], undoResolved: id});
  return (
    <ScreenScroll maxWidth={720}>
      {open.length ? <Banner tone="warning" title={`${countLabel(open.length, 'shipment needs', 'shipments need')} attention`}>Swipe a row for actions, or use the buttons.</Banner> : null}
      {open.length === 0 ? (
        <EmptyState variant="empty" icon="task_alt" headline="No open exceptions" body="Every problem is resolved. New ones show up here." action={{label: 'Restore resolved', onPress: () => set({resolved: []})}} />
      ) : open.map((x) => (
        <SwipeableRow key={x.id} actions={[{key: 'r', label: 'Resolve', icon: 'check', onPress: () => resolve(x.id)}, {key: 'o', label: 'Open', icon: 'open_in_new', onPress: () => nav.push({screen: 'shipment', params: {id: x.id}, title: x.id})}]}>
          <Card variant="outlined" style={{padding: 16, gap: 8}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`${x.id}: ${x.problem}`}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${hubName(x.from)} to ${hubName(x.to)} · ${x.delayMin} min late · ${x.courier.name}`}</Text>
            <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
              <Button variant="tonal" size="m" onPress={() => resolve(x.id)}>{`Resolve ${x.id}`}</Button>
              <Button variant="text" size="m" onPress={() => nav.push({screen: 'shipment', params: {id: x.id}, title: x.id})}>{`Open ${x.id}`}</Button>
            </View>
          </Card>
        </SwipeableRow>
      ))}
      <Snackbar inline open={!!s.undoResolved} action={{label: 'Undo', onPress: () => set({resolved: s.resolved.filter((r) => r !== s.undoResolved), undoResolved: null})}} onDismiss={() => set({undoResolved: null})}>
        {s.undoResolved ? `${s.undoResolved} resolved` : ''}
      </Snackbar>
    </ScreenScroll>
  );
}
