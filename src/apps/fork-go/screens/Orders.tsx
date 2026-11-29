import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Tabs} from '../../../components/navigation/Tabs';
import {Chip} from '../../../components/collections/Chip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Timeline} from '../../../components/collections/Timeline';
import {Rating} from '../../../components/forms/Rating';
import {FlowGrid} from '../grid';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {stagesFor, nextStage, addLine, money, type Order} from '../data';
import {Toast, type FgState} from '../ui';

const done = (o: Order) => o.stage >= 3;

export function Orders() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FgState>();
  const list = s.orders.filter((o) => (s.ordersTab === 'active' ? !done(o) : done(o)));
  return (
    <ScreenScroll maxWidth={720}>
      <Tabs tabs={[{key: 'active', label: 'Active'}, {key: 'past', label: 'Past'}]} activeKey={s.ordersTab} onChange={(k) => set({ordersTab: k})} />
      {list.length ? (
        <FlowGrid minItem={300}>
          {list.map((o) => {
            const st = stagesFor(o.mode)[o.stage];
            return (
              <Card key={o.id} variant="outlined" onPress={() => nav.push({screen: 'order', params: {id: o.id}, title: `Order ${o.id}`})}
                style={{padding: 16, gap: 8}}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{o.place}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{o.id} · {f.relativeDay(f.daysFromAnchor(o.day))} · {money(o.total)}</Text>
                {done(o) ? <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{st.title}</Text>
                  : <><Text style={[typescale.labelLarge, {color: colors.primary}]}>{st.title}</Text><LinearProgress value={(o.stage + 1) / 4} accessibilityLabel={`${st.title}, step ${o.stage + 1} of 4`} /></>}
              </Card>
            );
          })}
        </FlowGrid>
      ) : (
        <EmptyState icon="receipt_long" headline={s.ordersTab === 'active' ? 'No active orders' : 'No past orders yet'} body="When you order, it shows up here."
          action={{label: 'Find something to eat', onPress: () => nav.select('discover')}} />
      )}
      <Toast />
    </ScreenScroll>
  );
}

export function OrderDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FgState>();
  const o = s.orders.find((x) => x.id === route.params?.id) ?? s.orders[0];
  if (!o) return <EmptyState headline="Order not found" body="Go back to your orders." />;
  const stages = stagesFor(o.mode);
  const reorder = () => {
    let cart = s.cart;
    o.lines.forEach((l) => { for (let i = 0; i < l.qty; i++) cart = addLine(cart, l, l.options); });
    set({cart, placeId: o.placeId, toast: `${o.place} items added to cart`, undo: null});
    nav.select('cart');
  };
  const update = (patch: Partial<Order>) => set({orders: s.orders.map((x) => (x.id === o.id ? {...x, ...patch} : x))});
  return (
    <ScreenScroll maxWidth={560}>
      <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{o.place}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{o.mode === 'pickup' ? 'Pickup' : 'Delivery'} · {money(o.total)}</Text>
      <LinearProgress value={(o.stage + 1) / 4} accessibilityLabel={`Order progress, step ${o.stage + 1} of 4`} />
      <Timeline events={stages.map((st, i) => ({key: st.title, title: st.title, body: i <= o.stage ? st.body : undefined, icon: st.icon, status: i < o.stage || done(o) ? 'done' : i === o.stage ? 'current' : 'upcoming'}))} />
      {!done(o) ? <Button variant="tonal" size="m" onPress={() => update({stage: nextStage(o.stage, 4)})}>Simulate next step</Button> : (
        <>
          <SectionTitle>Rate this order</SectionTitle>
          <Rating value={o.rated} onChange={(v) => { update({rated: v}); set({toast: `Thanks, you gave ${o.place} ${v} out of 5`, undo: null}); }} label="Rate this order" />
          <Button variant="filled" size="m" onPress={reorder}>Reorder</Button>
        </>
      )}
      <SectionTitle>Items</SectionTitle>
      {o.lines.map((l) => <Text key={l.key} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{l.qty} x {l.name}</Text>)}
      <Toast />
    </ScreenScroll>
  );
}
