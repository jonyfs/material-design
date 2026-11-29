import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {List, ListItem} from '../../../components/collections/List';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Timeline} from '../../../components/collections/Timeline';
import {Banner} from '../../../components/collections/Banner';
import {ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {Deco} from '../../energy/ui';
import {L, DEMO_NOTE, usd, reverseOrder, type S} from '../data';

export function Activity() {
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const shown = s.orders.filter((o) => s.filter === 'all' || (s.filter === 'cancelled' ? o.status === 'cancelled' : o.side === s.filter && o.status === 'filled'));
  return (
    <ScreenScroll maxWidth={720}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {(['all', 'buy', 'sell', 'cancelled'] as const).map((f) => <Chip key={f} variant="filter" label={f[0].toUpperCase() + f.slice(1)} selected={s.filter === f} onPress={() => set({filter: f})} />)}
      </View>
      {shown.length === 0 ? (
        <EmptyState compact variant="noResults" headline="No orders here" body="Change the filter or simulate a trade." action={{label: 'Show all', onPress: () => set({filter: 'all'})}} />
      ) : (
        <Card variant="outlined">
          <List>
            {shown.map((o) => (
              <ListItem key={o.id} headline={`${o.side === 'buy' ? 'Bought' : 'Sold'} ${o.qty} ${o.code}`} supporting={`${usd(o.px)} · ${o.type} · ${o.status}`}
                leading={<Deco><Icon name={o.side === 'buy' ? 'north_east' : 'south_west'} /></Deco>}
                onPress={() => nav.push({screen: 'order', params: {id: o.id}, title: `Order ${o.id}`})} />
            ))}
          </List>
        </Card>
      )}
      <Banner tone="info">{DEMO_NOTE}</Banner>
    </ScreenScroll>
  );
}

export function OrderDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const o = s.orders.find((x) => x.id === route.params?.id) ?? s.orders[0];
  if (!o) return <ScreenScroll><EmptyState variant="empty" headline="Order not found" /></ScreenScroll>;
  const inst = L.find(o.code);
  const [why, setWhy] = React.useState<string | null>(null);
  const cancel = () => { const r = reverseOrder(s, o.id); if (r.patch) { set(r.patch); setWhy(null); } else setWhy(r.error ?? null); };
  return (
    <ScreenScroll maxWidth={560}>
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{`${o.side === 'buy' ? 'Buy' : 'Sell'} ${o.qty} ${o.code}`}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${inst.name}, ${o.type} order at ${usd(o.px)}, total ${usd(o.qty * o.px)}`}</Text>
      <Timeline events={[
        {key: 'p', title: 'Order placed', time: 'Today', status: 'done', icon: 'check'},
        {key: 'f', title: 'Filled in the simulator', time: 'Today', status: 'done', icon: 'check'},
        o.status === 'cancelled' ? {key: 'c', title: 'Reversed', body: 'Cash and holdings were restored.', status: 'error', icon: 'undo'} : {key: 's', title: 'Settled', body: 'No real money moved.', status: 'current'},
      ]} />
      {why ? <Banner tone="error" title="Cannot reverse" onDismiss={() => setWhy(null)}>{why}</Banner> : null}
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" disabled={o.status === 'cancelled'} onPress={cancel}>Reverse this order</Button>
        <Button variant="text" size="m" onPress={() => nav.push({screen: 'instrument', params: {code: o.code}, title: o.code})}>{`Open ${o.code}`}</Button>
      </View>
      <Banner tone="info">{DEMO_NOTE}</Banner>
    </ScreenScroll>
  );
}
