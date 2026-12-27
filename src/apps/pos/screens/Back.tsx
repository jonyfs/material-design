import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Select} from '../../../components/forms/Select';
import {Switch} from '../../../components/forms/Switch';
import {BusinessHoursEditor} from '../../../components/forms/BusinessHoursEditor';
import {Countdown} from '../../../components/collections/Countdown';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Skeleton, SkeletonGroup} from '../../../components/collections/Skeleton';
import {ExpressiveNavBar} from '../../../components/expressive/ExpressiveNavBar';
import {ComboChart} from '../../../components/charts/ComboChart';
import {BarChart} from '../../../components/charts/BarChart';
import {WaffleChart} from '../../../components/charts/WaffleChart';
import {ScreenScroll, SectionTitle, Grid, useAppNav, useAppState, countLabel} from '../../_shared';
import {Txt, Row, Stat} from '../kit';
import {pos, menu, itemOf, tableOf, money, CATS, HOURS, DEMO_HOUR, OPEN_HOUR, BASE_SALES, BASE_ORDERS, BASE_MIX, BASE_TOP, orderTotals, type Cat, type PosState} from '../data';

const CAT_ICON: Record<Cat, string> = {Starters: 'tapas', Mains: 'dinner_dining', Desserts: 'icecream', Drinks: 'local_cafe'};

export function MenuScreen() {
  const nav = useAppNav();
  const [s, set] = useAppState<PosState, PosState>();
  const open = s.orders.filter((o) => o.status === 'open');
  const target = open.find((o) => o.id === s.menuOrder);
  const items = menu.filter((m) => m.cat === s.menuCat);
  const add = (id: string) => target && set((st: PosState) => ({orders: st.orders.map((o) => {
    if (o.id !== target.id || o.status !== 'open') return o;
    const cur = o.lines.find((l) => l.itemId === id)?.qty ?? 0;
    return {...o, lines: pos.setQty(o.lines, id, cur + 1), kitchen: o.kitchen === 'served' ? 'none' as const : o.kitchen};
  })}));
  return (
    <ScreenScroll maxWidth={720}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented dishes and prices.</Txt>
      <Select label="Add to order" value={target ? target.id : ''} placeholder={open.length ? 'Choose an order' : 'No open orders'}
        options={open.map((o) => ({label: `${tableOf(o.tableId).name} (${countLabel(o.lines.reduce((a, l) => a + l.qty, 0), 'item')})`, value: o.id}))} onChange={(v) => set({menuOrder: v})} />
      <ExpressiveNavBar accessibilityLabel="Menu categories" activeKey={s.menuCat} onChange={(k) => set({menuCat: k})} destinations={CATS.map((c) => ({key: c, label: c, icon: <Icon name={CAT_ICON[c]} />}))} />
      {items.map((m) => {
        const off = !!s.off[m.id];
        const inOrder = target?.lines.find((l) => l.itemId === m.id)?.qty ?? 0;
        return (
          <Card key={m.id} variant="outlined" style={{padding: 16, gap: 8}}>
            <Row gap={12}>
              <View style={{flex: 1, minWidth: 160}}>
                <Txt t="titleMedium">{m.name}</Txt>
                <Txt c="onSurfaceVariant">{`${money(m.price)} · ${m.prep} min prep${inOrder ? ` · ${inOrder} on this order` : ''}`}</Txt>
                {off ? <Txt t="labelMedium" c="error">Sold out</Txt> : null}
              </View>
              <Row gap={8}>
                <Txt t="labelMedium" c="onSurfaceVariant">Available</Txt>
                <Switch accessibilityLabel={`${m.name} available`} value={!off} onValueChange={(v) => set((st: PosState) => ({off: {...st.off, [m.id]: !v}}))} />
              </Row>
            </Row>
            <Row><Button variant="tonal" size="m" disabled={off || !target} onPress={() => add(m.id)}>{target ? `Add ${m.name} to ${tableOf(target.tableId).name}` : `Add ${m.name}`}</Button></Row>
          </Card>
        );
      })}
      {!target && open.length ? <Txt c="onSurfaceVariant">Choose an order above to enable Add.</Txt> : null}
      {!open.length ? <EmptyState compact variant="empty" headline="No open orders" body="Seat a party first." action={{label: 'Go to floor', onPress: () => nav.select('floor')}} /> : null}
    </ScreenScroll>
  );
}

export function Kitchen() {
  const nav = useAppNav();
  const [s, set] = useAppState<PosState, PosState>();
  const tickets = s.orders.filter((o) => o.status === 'open' && (o.kitchen === 'cooking' || o.kitchen === 'ready'));
  const setK = (id: string, kitchen: 'ready' | 'served') => set((st: PosState) => ({orders: st.orders.map((o) => (o.id === id && o.status === 'open' ? {...o, kitchen} : o))}));
  return (
    <ScreenScroll maxWidth={800}>
      <Txt t="labelSmall" c="onSurfaceVariant">Timers start when an order is sent to the kitchen.</Txt>
      <SectionTitle>{countLabel(tickets.length, 'ticket')}</SectionTitle>
      {tickets.length === 0 ? <EmptyState compact variant="empty" headline="No tickets" body="Send an order to the kitchen from its detail screen." action={{label: 'Open orders', onPress: () => nav.select('orders')}} /> : (
        <Grid minItem={280}>
          {tickets.map((o) => (
            <Card key={o.id} variant="filled" style={{padding: 16, gap: 8}}>
              <Txt t="titleMedium">{tableOf(o.tableId).name}</Txt>
              {o.lines.map((l) => <Txt key={l.itemId}>{`${l.qty} x ${itemOf(l.itemId)?.name}`}</Txt>)}
              {o.kitchen === 'cooking' && o.readyAt ? <Countdown endsAt={o.readyAt} warnBelow={60} onExpired={() => undefined} /> : null}
              {o.kitchen === 'ready' ? <Txt t="labelLarge" c="primary">Ready to serve</Txt> : null}
              <Row>
                {o.kitchen === 'cooking' ? <Button variant="filled" size="m" onPress={() => setK(o.id, 'ready')}>{`Mark ${tableOf(o.tableId).name} ready`}</Button> : null}
                {o.kitchen === 'ready' ? <Button variant="filled" size="m" onPress={() => setK(o.id, 'served')}>{`Serve ${tableOf(o.tableId).name}`}</Button> : null}
                <Button variant="text" size="m" onPress={() => nav.push({screen: 'order', params: {id: o.id}, title: `${tableOf(o.tableId).name} order`})}>{`Open ${tableOf(o.tableId).name} order`}</Button>
              </Row>
            </Card>
          ))}
        </Grid>
      )}
    </ScreenScroll>
  );
}

export function Reports() {
  const [s, set] = useAppState<PosState, PosState>();
  const paid = s.orders.filter((o) => o.status === 'paid');
  const hourIx = DEMO_HOUR - OPEN_HOUR;
  const sales = BASE_SALES.slice();
  const counts = BASE_ORDERS.slice();
  for (const o of paid) { sales[hourIx] += o.paid; counts[hourIx] += 1; }
  const cut = <T,>(a: T[]) => pos.cutAtHour(a, hourIx);
  const total = cut(sales).reduce((a, b) => a + b, 0);
  const n = cut(counts).reduce((a, b) => a + b, 0);
  const mix = {...BASE_MIX};
  const top = new Map<string, number>(BASE_TOP);
  for (const o of paid) for (const l of o.lines) { const it = itemOf(l.itemId)!; mix[it.cat] += l.qty; top.set(it.name, (top.get(it.name) ?? 0) + l.qty); }
  const topRows = [...top].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  const refresh = () => {
    set({reportLoading: true});
    // Press handler that starts a real-time delay: the loading state is a demo of Skeleton.
    setTimeout(() => set({reportLoading: false}), 700);
  };
  return (
    <ScreenScroll maxWidth={800}>
      <Txt t="labelSmall" c="onSurfaceVariant">{`Demo data. Sales are reported up to ${DEMO_HOUR}:30 today.`}</Txt>
      <Row><Button variant="tonal" size="m" icon={<Icon name="refresh" />} onPress={refresh}>Refresh reports</Button></Row>
      {s.reportLoading ? (
        <SkeletonGroup label="Loading reports"><Skeleton variant="rect" height={90} /><Skeleton variant="rect" height={200} /><Skeleton variant="text" lines={3} /></SkeletonGroup>
      ) : (
        <>
          <Grid minItem={150}>
            <Stat label="Sales today" value={money(total)} hint={`${countLabel(paid.length, 'order')} paid this session`} />
            <Stat label="Orders today" value={String(n)} />
            <Stat label="Average check" value={n ? money(Math.round(total / n)) : money(0)} />
          </Grid>
          <SectionTitle>Sales and orders by hour</SectionTitle>
          <ComboChart title="Sales and orders by hour" height={240} labels={cut(HOURS)} barUnit="$" bars={{label: 'Sales ($)', data: cut(sales).map((c) => Math.round(c / 100))}} line={{label: 'Orders', data: cut(counts)}} />
          <SectionTitle>Items sold by category</SectionTitle>
          <WaffleChart slices={CATS.map((c) => ({label: c, value: mix[c]}))} columns={10} rows={10} />
          <SectionTitle>Top items</SectionTitle>
          <BarChart title="Top items" orientation="horizontal" height={220} labels={topRows.map((r) => r[0])} series={[{label: 'Sold', data: topRows.map((r) => r[1])}]} />
        </>
      )}
      <SectionTitle>Service hours</SectionTitle>
      <Txt c="onSurfaceVariant">{`Open ${countLabel(pos.weeklyHours(s.hours), 'hour')} per week`}</Txt>
      <BusinessHoursEditor value={s.hours} onChange={(v) => set({hours: v})} />
    </ScreenScroll>
  );
}
