import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Banner} from '../../../components/collections/Banner';
import {Button} from '../../../components/buttons/Button';
import {Card} from '../../../components/core/Card';
import {Avatar, AvatarGroup} from '../../../components/core/Avatar';
import {Badge} from '../../../components/core/Badge';
import {Checkbox} from '../../../components/forms/Checkbox';
import {Timeline} from '../../../components/collections/Timeline';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {LineChart, Sparkline} from '../../../components/charts/LineChart';
import {BarChart} from '../../../components/charts/BarChart';
import {DonutChart} from '../../../components/charts/DonutChart';
import {WeekStrip} from '../../../components/forms/WeekStrip';
import {Calendar} from '../../../components/expressive/Calendar';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Skeleton, SkeletonGroup} from '../../../components/collections/Skeleton';
import {List, ListItem} from '../../../components/collections/List';
import {AppBarWithSearch} from '../../../components/navigation/AppBarWithSearch';
import {Grid, countLabel} from '../../_shared';
import {sim, useCtl, useL, useSim} from '../store';
import {Page, HubTabs, useTab, Kpi, Section, Muted} from '../ui';
import {kpis, lowStock, orderCounts, windowLabels, dayLabels} from '../selectors';
import {usd, timeLabel, isoDay, isoTime, stamp, pct} from '../fmt';
import {ControlRoom} from './ControlRoom';

export function Home() {
  const [tab, setTab] = useTab('home', 'overview');
  return (
    <Page screen="home">
      <HubTabs tabs={[{key: 'overview', label: 'Overview'}, {key: 'room', label: 'Control room'}, {key: 'tasks', label: 'Tasks'}]} active={tab} onChange={setTab} />
      {tab === 'overview' ? <Overview /> : tab === 'room' ? <ControlRoom /> : <Tasks />}
    </Page>
  );
}

function Overview() {
  const ctl = useCtl();
  const s = useSim((x) => x);
  const k = kpis(s);
  const low = lowStock(s);
  const counts = orderCounts(s);
  const labels = React.useMemo(() => windowLabels(s, s.series.revenue.length), [s]);
  const tourDone = useL((x) => x.tourDone);
  const open = (id: string, tab?: string) => { if (tab) ctl.set({tabs: {...ctl.store.getState().tabs, [id]: tab}}); ctl.nav.current?.select(id); };
  if (s.series.cash.length === 0) {
    return <SkeletonGroup label="Loading the dashboard"><Skeleton variant="rect" height={96} /><Skeleton variant="rect" height={180} /><Skeleton variant="text" lines={3} /><Banner tone="info" icon="play_arrow">Press Paused to turn Live on and the numbers arrive.</Banner></SkeletonGroup>;
  }
  return (
    <>
      <AppBarWithSearch placeholder="Search customers, products, invoices" onExpand={() => ctl.set({overlay: 'palette'})} />
      {tourDone ? null : <Banner tone="info" icon="help" title="New here?" actions={[{label: 'Take the tour', onPress: () => ctl.nav.current?.push({screen: 'tour', title: 'Help and tour'})}]}>A one-minute walk through the five sections.</Banner>}
      <Grid minItem={200}>
        <Kpi label="Cash and bank" value={usd(k.cash)} delta={k.cashDelta} trend={s.series.cash.map((c) => c / 100)} onPress={() => open('finance', 'cash')} />
        <Kpi label="Open orders" value={String(k.openOrders)} trend={s.series.orders} onPress={() => open('ops', 'orders')} />
        <Kpi label="Receivables" value={usd(k.ar)} improveWhen="down" onPress={() => open('finance', 'receivables')} />
        <Kpi label="Inventory value" value={usd(k.inventory)} onPress={() => open('ops', 'inventory')} />
      </Grid>
      <View style={{gap: 8}}>
        {k.drafts > 0 ? <Banner tone="warning" title={`${k.drafts} invoice${k.drafts === 1 ? '' : 's'} waiting for approval`} actions={[{label: 'Review', onPress: () => open('finance', 'invoices')}]}>Approve them to post revenue and receivables.</Banner> : null}
        {low.length > 0 ? <Banner tone="error" title={`${low.length} product${low.length === 1 ? '' : 's'} below the reorder point`} actions={[{label: 'See stock', onPress: () => open('ops', 'inventory')}]}>Purchase orders are raised automatically when stock stays low.</Banner> : null}
        {k.overdue > 0 ? <Banner tone="warning" title={`${usd(k.overdue)} is overdue`} actions={[{label: 'Receivables', onPress: () => open('finance', 'receivables')}]}>Follow up with the customers in the ageing report.</Banner> : null}
      </View>
      <Grid minItem={320}>
        <Section title="Order value per 15 minutes" action={<Muted>{`Last ${countLabel(s.series.revenue.length, 'step')}`}</Muted>}>
          <LineChart series={[{label: 'Order value', data: s.series.revenue.map((v) => v / 100)}]} labels={labels} height={180} area unit=" USD" title="Order value" accessibilityLabel={`Order value in the last ${countLabel(s.series.revenue.length, 'step')}, total ${usd(k.revenueWindow)}`} />
          <Muted>{`Total in window ${usd(k.revenueWindow)} from ${countLabel(k.ordersWindow, 'order')}.`}</Muted>
        </Section>
        <Section title="Daily revenue and cost">
          <BarChart series={[{label: 'Orders', data: s.daily.map((d) => d.revenue / 100)}, {label: 'Cost of goods', data: s.daily.map((d) => d.cogs / 100)}]} labels={dayLabels(s)} height={180} unit=" USD" title="Daily revenue and cost" accessibilityLabel="Daily order value and cost of goods" />
        </Section>
      </Grid>
      <Grid minItem={320}>
        <Section title="Orders by status">
          <DonutChart slices={Object.entries(counts).filter(([, v]) => v > 0).map(([label, value]) => ({label, value}))} size={180} centerLabel="Orders" centerValue={String(s.salesOrders.length)} title="Orders by status" accessibilityLabel="Orders by status" />
        </Section>
        <Section title="Cash trend">
          <Sparkline data={s.series.cash.map((c) => c / 100)} height={72} area accessibilityLabel={`Cash trend, now ${usd(k.cash)}`} />
          <Muted>{`Net profit to date ${usd(k.net)}, gross margin ${pct(k.gross, k.revenue)}%.`}</Muted>
        </Section>
      </Grid>
      <Grid minItem={320}>
        <Section title="Live activity" action={<Button variant="text" size="m" onPress={() => ctl.nav.current?.push({screen: 'activity', title: 'Activity log'})}>See all</Button>}>
          <Timeline events={s.events.slice(0, 6).map((e) => ({key: e.id, title: e.msg, time: stamp(e.at), icon: ICON[e.kind] ?? 'bolt', status: 'done' as const}))} />
        </Section>
        <Section title="Who is online">
          <AvatarGroup people={s.presence.map((p) => ({name: p.name}))} max={6} size="m" />
          <List>
            {s.presence.map((p) => (
              <ListItem key={p.name} headline={p.name} supporting={`${p.role}, ${p.status}`} leading={<Avatar name={p.name} size="s" status={p.status as 'online' | 'away' | 'busy' | 'offline'} />} />
            ))}
          </List>
        </Section>
      </Grid>
    </>
  );
}

const ICON: Record<string, string> = {order: 'shopping_cart', shipment: 'local_shipping', stock: 'inventory_2', receipt: 'move_to_inbox', invoice: 'receipt_long', payment: 'payments', overdue: 'schedule', customer: 'person_add', close: 'lock'};

function Tasks() {
  const ctl = useCtl();
  const {colors} = useTheme();
  const s = useSim((x) => x);
  const done = useL((x) => x.done);
  const k = kpis(s);
  const day = isoDay(s.clock);
  const [sel, setSel] = React.useState(day);
  const [mine, setMine] = React.useState<{id: string; title: string; start: string | number | Date; end?: string | number | Date}[]>([]);
  const tasks = [
    {key: 'drafts', label: `Approve ${k.drafts} draft invoice${k.drafts === 1 ? '' : 's'}`, auto: k.drafts === 0},
    {key: 'bank', label: `Reconcile ${k.unmatched} bank transaction${k.unmatched === 1 ? '' : 's'}`, auto: k.unmatched === 0},
    {key: 'low', label: `Review ${lowStock(s).length} low-stock product${lowStock(s).length === 1 ? '' : 's'}`, auto: lowStock(s).length === 0},
    {key: 'po', label: `Receive ${countLabel(s.purchaseOrders.filter((p) => p.status === 'sent' || p.status === 'partial').length, 'open purchase order')}`, auto: false},
    {key: 'close', label: 'Close the month', auto: false},
  ];
  const days = Array.from({length: 7}, (_, i) => ({date: isoDay(s.clock + i * 1440), availability: (i % 3 === 0 ? 'few' : 'open') as 'few' | 'open'}));
  const deliveries = s.salesOrders.filter((o) => o.status === 'shipped' || o.status === 'picking').slice(0, 4);
  const events = React.useMemo(() => s.salesOrders.filter((o) => o.status !== 'cancelled').slice(0, 8).map((o) => ({id: o.id, title: `${o.id} ${sim.customerName(s, o.customer)}`, start: isoTime(o.created), end: isoTime(o.created + 60)})), [s]);
  return (
    <>
      <Section title="Today's tasks">
        {tasks.map((t) => (
          <View key={t.key} style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48}}>
            <Checkbox accessibilityLabel={t.label} checked={t.auto || !!done[t.key]} disabled={t.auto} onChange={(v) => ctl.set({done: {...ctl.store.getState().done, [t.key]: v}})} />
            <Text style={{color: colors.onSurface, flexShrink: 1, textDecorationLine: t.auto || done[t.key] ? 'line-through' : 'none'}}>{t.label}</Text>
          </View>
        ))}
        <LinearProgress accessibilityLabel="Task progress" value={tasks.filter((t) => t.auto || done[t.key]).length / tasks.length} />
        <Muted>Tasks that the data already satisfies are checked for you.</Muted>
      </Section>
      <Section title="Calendar glance">
        <WeekStrip days={days} selected={sel} onSelect={setSel} locale="en-US" />
        <Muted>{`Selected day ${sel}. ${countLabel(s.salesOrders.filter((o) => isoDay(o.created) === sel).length, 'order was', 'orders were')} created that day.`}</Muted>
        {deliveries.length === 0 ? <Muted>No deliveries in progress.</Muted> : deliveries.map((o) => (
          <AppointmentCard key={o.id} start={isoTime(o.created)} minutes={60} client={{name: sim.customerName(s, o.customer)}} services={[`Order ${o.id}`]} staff="Dock crew" status={o.status === 'shipped' ? 'inService' : 'scheduled'} price={o.net / 100} currency="USD" timeZone="UTC" locale="en-US"
            onPress={() => ctl.nav.current?.push({screen: 'order', params: {id: o.id}, title: o.id})} />
        ))}
      </Section>
      <Section title="Order calendar">
        <Calendar events={[...events, ...mine]} defaultView="week" date={isoDay(s.clock)} timeZone="UTC" locale="en-US" height={420} hideWeekends={false}
          onEventCreate={(e) => { setMine((m) => [...m, {...e, id: `mine-${m.length + 1}`, title: e.title || 'Reminder'}]); ctl.say('home', 'Reminder added (simulated)'); }}
          onEventClick={(o) => { const id = String(o.title ?? '').split(' ')[0]; if (s.salesOrders.some((x) => x.id === id)) ctl.nav.current?.push({screen: 'order', params: {id}, title: id}); }} />
      </Section>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Badge count={s.notifications.filter((n) => !n.read).length} label="unread notifications" /><Muted>{`Updated ${timeLabel(s.clock)} simulated time`}</Muted></View>
    </>
  );
}

