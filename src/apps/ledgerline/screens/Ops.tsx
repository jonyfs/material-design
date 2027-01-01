import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Card} from '../../../components/core/Card';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {Timeline} from '../../../components/collections/Timeline';
import {Accordion} from '../../../components/collections/Accordion';
import {CircularProgress} from '../../../components/collections/CircularProgress';
import {LineChart} from '../../../components/charts/LineChart';
import {ParetoChart} from '../../../components/charts/LollipopChart';
import {TreemapChart} from '../../../components/charts/FunnelChart';
import {HeatmapChart} from '../../../components/charts/RadarChart';
import {ScatterChart} from '../../../components/charts/ScatterChart';
import {HexbinChart} from '../../../components/charts/HexbinChart';
import {WaffleChart} from '../../../components/charts/WaffleChart';
import {GanttChart} from '../../../components/charts/CandlestickChart';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {RangeSlider} from '../../../components/forms/RangeSlider';
import {Select} from '../../../components/forms/Select';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {Slider} from '../../../components/forms/Slider';
import {TextField} from '../../../components/forms/TextField';
import {StaffPicker} from '../../../components/forms/StaffPicker';
import {ServiceSelect} from '../../../components/forms/ServiceSelect';
import {TimeSlotPicker} from '../../../components/forms/TimeSlotPicker';
import {BusinessHoursEditor} from '../../../components/forms/BusinessHoursEditor';
import {Rating} from '../../../components/forms/Rating';
import {ChipInput} from '../../../components/forms/ChipInput';
import {DatePicker} from '../../../components/expressive/DatePicker';
import {ShortNavigationBar} from '../../../components/expressive/ShortNavigationBar';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {Stepper} from '../../../components/navigation/Stepper';
import {BottomSheet} from '../../../components/sheets/BottomSheet';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {GroupedMenu} from '../../../components/navigation/GroupedMenu';
import {VerticalSlider} from '../../../components/forms/VerticalSlider';
import {Grid, useAppNav, Deco, countLabel} from '../../_shared';
import {sim, useSimView, useCtl, useSim, useL, deepEqual} from '../store';
import {CopyableText} from '../../../components/core/CopyableText';
import {FittedText} from '../../../components/core/FittedText';
import {ListDetailLayout} from '../../../components/navigation/ListDetailLayout';
import {Page, HubTabs, useTab, Section, Muted, Body, StatusChip, DataTable, Filters, Heading, RoleSwatchPicker} from '../ui';
import {stockRows} from '../selectors';
import {usd, stamp, dayLabel, isoDay, isoTime, parseCents} from '../fmt';

const TABS = [{key: 'inventory', label: 'Stock', icon: 'inventory_2'}, {key: 'orders', label: 'Orders', icon: 'shopping_cart'}, {key: 'purchasing', label: 'Purchasing', icon: 'shopping_bag'}, {key: 'suppliers', label: 'Suppliers', icon: 'factory'}, {key: 'warehouses', label: 'Sites', icon: 'warehouse'}];
const useId = (route?: unknown): string => ((route as {params?: {id?: string}} | undefined)?.params?.id) ?? '';

export function Ops() {
  const [tab, setTab] = useTab('ops', 'inventory');
  const compact = useAppNav().layout.sizeClass === 'compact';
  return (
    <Page screen="ops">
      {compact ? <HubTabs tabs={TABS.map((t) => ({key: t.key, label: t.label}))} active={tab} onChange={setTab} /> : <ShortNavigationBar accessibilityLabel="Operations sections" items={TABS.map((t) => ({key: t.key, label: t.label, icon: <Icon name={t.icon} />}))} activeKey={tab} onChange={setTab} />}
      {tab === 'inventory' ? <Stock /> : tab === 'orders' ? <Orders /> : tab === 'purchasing' ? <Purchasing /> : tab === 'suppliers' ? <Suppliers /> : <Sites />}
    </Page>
  );
}

type StockRow = ReturnType<typeof stockRows>[number];
/** A coarse signature: the charts redraw when a figure moves by a visible step, not on every unit sold. */
const coarse = (rows: StockRow[]) => rows.map((r) => [r.total >> 4, r.free >> 4, Math.round(r.value / 500)]);
/** The five stock charts: re-render only when the stock figures they draw change, not on every tick. */
const StockCharts = React.memo(function StockCharts({all, cats, treemap}: {all: StockRow[]; cats: string[]; treemap: {label: string; value: number}[]}) {
  return (
    <Grid minItem={320}>
      <Section title="Value by category"><TreemapChart nodes={treemap} height={180} title="Inventory value" accessibilityLabel="Inventory value by category" /></Section>
      <Section title="Where the value sits (Pareto)"><ParetoChart rows={[...all].sort((a, b) => b.value - a.value).slice(0, 8).map((r) => ({label: r.name, value: Math.round(r.value)}))} height={200} threshold={80} unit=" USD" title="Top products by value" accessibilityLabel="Pareto of inventory value" /></Section>
      <Section title="Stock by site and category"><HeatmapChart rowLabels={cats} colLabels={sim.WAREHOUSES.map((w) => w.id)} matrix={cats.map((c) => ['hb', 'np', 'sc'].map((w) => all.filter((r) => r.cat === c).reduce((a, r) => a + (r as unknown as Record<string, number>)[w], 0)))} title="Units by site" accessibilityLabel="Units by site and category" /></Section>
      <Section title="Price against free stock"><ScatterChart bubble height={200} series={[{label: 'Products', points: all.map((r) => ({x: r.price, y: r.free, r: r.value / 400, label: r.name}))}]} title="Price against free stock" accessibilityLabel="Scatter of price against free stock" /></Section>
      <Section title="Cost and stock density"><HexbinChart height={200} radius={22} points={all.map((r) => ({x: r.cost, y: r.total}))} title="Density" accessibilityLabel="Hexbin of cost and stock" /></Section>
    </Grid>
  );
}, (p, n) => deepEqual(coarse(p.all), coarse(n.all)));

function Stock() {
  const nav = useAppNav();
  // Narrow subscription: the table and charts depend on the per-product rows only, so a tick that moves no stock keeps this screen (and the one under a pushed detail) from rendering.
  const {all} = useL((st) => ({all: stockRows(st.sim)}), deepEqual);
  const [q, setQ] = React.useState('');
  const [cat, setCat] = React.useState('all');
  const [range, setRange] = React.useState<[number, number]>([0, 1000]);
  const [filters, setFilters] = React.useState(false);
  const [sortMenu, setSortMenu] = React.useState(false);
  const [sortBy, setSortBy] = React.useState('name');
  const rows = [...all].sort((a, b) => (sortBy === 'value' ? b.value - a.value : sortBy === 'free' ? a.free - b.free : a.name.localeCompare(b.name))).filter((r) => (cat === 'all' || r.cat === cat) && r.total >= range[0] && r.total <= range[1] && (!q || `${r.name} ${r.sku}`.toLowerCase().includes(q.toLowerCase())));
  const cats = [...new Set(all.map((r) => r.cat))];
  const treemap = cats.map((c) => ({label: c, value: Math.max(1, all.filter((r) => r.cat === c).reduce((a, r) => a + r.value, 0))}));
  return (
    <>
      <View style={{flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
        <View style={{flex: 1, minWidth: 220}}>
          <Autocomplete label="Find a product" value={q} options={all.map((r) => ({label: r.name, value: r.sku, supporting: r.sku}))} onChangeText={setQ} onSelect={(o) => nav.push({screen: 'product', params: {id: o.value}, title: o.label})} />
        </View>
        <Button variant="tonal" size="m" icon={<Icon name="filter_list" />} onPress={() => setFilters(true)}>Filters</Button>
        <View><Button variant="outlined" size="m" icon={<Icon name="sort" />} onPress={() => setSortMenu(!sortMenu)}>{`Sort: ${sortBy}`}</Button>
          <GroupedMenu open={sortMenu} onDismiss={() => setSortMenu(false)} groups={[{key: 'sort', label: 'Sort by', selectionMode: 'single', selected: [sortBy], items: [{key: 'name', label: 'Name'}, {key: 'value', label: 'Value'}, {key: 'free', label: 'Lowest free stock'}]}]} onSelectionChange={(_, sel) => { if (sel[0]) setSortBy(sel[0]); setSortMenu(false); }} /></View>
      </View>
      <Filters label="Category" value={cat} onChange={setCat} options={[{key: 'all', label: 'All'}, ...cats.map((c) => ({key: c, label: c}))]} />
      <DataTable title={`Stock (${countLabel(rows.length, 'product')})`} height={380} onRow={(r) => nav.push({screen: 'product', params: {id: r.sku}, title: String(r.name)})}
        columns={[{key: 'sku', label: 'SKU', width: 90}, {key: 'name', label: 'Product', width: 190}, {key: 'total', label: 'On hand', render: 'bar', width: 120}, {key: 'free', label: 'Free', render: 'number', width: 70}, {key: 'reorder', label: 'Reorder at', render: 'number', width: 90}, {key: 'value', label: 'Value', render: 'number', currency: 'USD', width: 110}]}
        rows={rows} />
      <StockCharts all={all} cats={cats} treemap={treemap} />
      <SideSheet open={filters} variant="modal" headline="Stock filters" onDismiss={() => setFilters(false)} actions={<><Button variant="text" size="m" onPress={() => { setRange([0, 1000]); setCat('all'); }}>Reset</Button><Button variant="filled" size="m" onPress={() => setFilters(false)}>Apply</Button></>}>
        <View style={{gap: 16, padding: 8}}>
          <RangeSlider value={range} min={0} max={1000} step={10} minGap={10} onChange={setRange} format={(n) => `${n} units`} labels={['Min on hand', 'Max on hand']} />
          <Select label="Category" value={cat} onChange={setCat} options={[{label: 'All', value: 'all'}, ...cats.map((c) => ({label: c, value: c}))]} />
        </View>
      </SideSheet>
    </>
  );
}

function Orders() {
  const ctl = useCtl();
  const nav = useAppNav();
  const s = useSim((x) => x);
  const [f, setF] = React.useState('all');
  const [peek, setPeek] = React.useState<string | null>(null);
  const peekOrder = s.salesOrders.find((o) => o.id === peek);
  const rows = s.salesOrders.filter((o) => f === 'all' || o.status === f).slice(0, 14);
  const counts = ['new', 'picking', 'shipped', 'delivered', 'cancelled'].map((k) => ({label: k, value: s.salesOrders.filter((o) => o.status === k).length})).filter((c) => c.value > 0);
  const active = s.salesOrders.filter((o) => o.status === 'new' || o.status === 'picking' || o.status === 'shipped').slice(0, 8);
  const t0 = Math.min(...active.map((o) => o.created), s.clock);
  return (
    <>
      <Filters label="Order status" value={f} onChange={setF} options={['all', 'new', 'picking', 'shipped', 'delivered', 'cancelled'].map((k) => ({key: k, label: k === 'all' ? 'All' : k}))} />
      <Grid minItem={320}>
        <Section title="Orders"><WaffleChart slices={counts} columns={10} rows={6} unit=" orders" title="Order mix" accessibilityLabel="Orders by status" /></Section>
        <Section title="Fulfilment schedule">
          {active.length ? <GanttChart height={200} tasks={active.map((o, i) => ({label: o.id, start: (o.created - t0) / 15, end: (Math.max(o.shippedAt ?? s.clock, o.created) - t0) / 15 + 2, row: i}))} title="Order lead time" accessibilityLabel="Gantt of open orders" /> : <Muted>No open orders.</Muted>}
        </Section>
      </Grid>
      {rows.length === 0 ? <EmptyState variant="noResults" headline="No orders in this state" action={{label: 'Show all', onPress: () => setF('all')}} /> : (
        <ListDetailLayout
          selected={!!peek} onBack={() => setPeek(null)} listLabel="Orders" detailLabel="Order summary"
          list={(
            <List>
              {rows.map((o) => (
                <ListItem key={o.id} headline={`${o.id} ${sim.customerName(s, o.customer)}`} supporting={`${usd(o.net)}, ${o.lines.length} line${o.lines.length === 1 ? '' : 's'}, ${stamp(o.created)}`} trailing={<StatusChip status={o.status} />} onPress={() => setPeek(o.id)} />
              ))}
            </List>
          )}
          detail={peekOrder ? (
            <Section title={`${peekOrder.id} for ${sim.customerName(s, peekOrder.customer)}`} action={<StatusChip status={peekOrder.status} />}>
              <Body>{`Net ${usd(peekOrder.net)}, ${peekOrder.lines.length} line${peekOrder.lines.length === 1 ? '' : 's'}, created ${stamp(peekOrder.created)}.`}</Body>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                <Button variant="filled" size="m" disabled={!['new', 'picking', 'shipped'].includes(peekOrder.status)} onPress={() => ctl.run('ops', (x) => sim.advanceOrder(x, peekOrder.id), () => ({screen: 'ops', msg: `${peekOrder.id} moved on`}))}>Move to next step</Button>
                <Button variant="outlined" size="m" onPress={() => nav.push({screen: 'order', params: {id: peekOrder.id}, title: peekOrder.id})}>Open full detail</Button>
              </View>
            </Section>
          ) : <Muted>Select an order to see its summary.</Muted>}
        />
      )}
      <Button variant="tonal" size="m" onPress={() => { const o = s.salesOrders.find((x) => x.status === 'new' || x.status === 'picking'); if (o) ctl.run('ops', (x) => sim.advanceOrder(x, o.id), () => ({screen: 'ops', msg: `${o.id} moved on`})); }}>Move the oldest open order on</Button>
    </>
  );
}

function Purchasing() {
  const ctl = useCtl();
  const nav = useAppNav();
  const s = useSim((x) => x);
  const [sup, setSup] = React.useState(s.suppliers[0].id);
  const [sku, setSku] = React.useState(s.products[0].sku);
  const [qty, setQty] = React.useState(50);
  const [cost, setCost] = React.useState('');
  const p = s.products.find((x) => x.sku === sku)!;
  const create = () => {
    const c = cost ? parseCents(cost) : p.cost;
    if (c === null || c === 0) { ctl.say('ops', 'Enter a unit cost like 12.50.'); return; }
    ctl.run('ops', (x) => sim.createPurchaseOrder(x, {supplier: sup, lines: [{sku, qty, cost: c}]}), (r) => ({screen: 'ops', msg: `Purchase order ${r.id} sent`}));
  };
  return (
    <>
      <Section title="New purchase order">
        <Select label="Supplier" value={sup} onChange={setSup} options={s.suppliers.map((x) => ({label: x.name, value: x.id}))} />
        <Select label="Product" value={sku} onChange={setSku} options={s.products.map((x) => ({label: `${x.name} (${x.sku})`, value: x.sku}))} />
        <NumberStepper label="Quantity" value={qty} min={1} max={5000} step={10} onChange={setQty} />
        <TextField variant="outlined" label="Unit cost" prefix="$" keyboardType="decimal-pad" value={cost} supporting={`Leave empty for the list cost ${usd(p.cost)}`} onChangeText={setCost} />
        <Button variant="filled" size="m" onPress={create}>Send order</Button>
      </Section>
      <Section title="Purchase orders">
        <List>
          {s.purchaseOrders.slice(0, 10).map((po) => (
            <ListItem key={po.id} headline={`${po.id} ${(s.suppliers.find((x) => x.id === po.supplier) ?? {name: po.supplier}).name}`} supporting={`${countLabel(po.lines.reduce((a, l) => a + l.qty, 0), 'unit')}, received ${po.lines.reduce((a, l) => a + l.received, 0)}`} trailing={<StatusChip status={po.status} />} onPress={() => nav.push({screen: 'po', params: {id: po.id}, title: po.id})} />
          ))}
        </List>
        {s.purchaseOrders.length === 0 ? <EmptyState variant="empty" headline="No purchase orders yet" body="They are raised when stock drops below the reorder point." compact /> : null}
      </Section>
    </>
  );
}

function Suppliers() {
  const nav = useAppNav();
  const s = useSim((x) => x);
  return (
    <List>
      {s.suppliers.map((x) => (
        <ListItem key={x.id} headline={x.name} supporting={`${x.email}, lead time ${x.leadDays} days`} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'supplier', params: {id: x.id}, title: x.name})} />
      ))}
    </List>
  );
}

function Sites() {
  const nav = useAppNav();
  const [factor, setFactor] = React.useState(50);
  const s = useSim((x) => x);
  return (
    <>
    <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>
      <VerticalSlider accessibilityLabel="Safety stock factor" value={factor} min={0} max={100} step={5} height={120} onValueChange={setFactor} valueText={`${factor} percent`} />
      <Muted>{`Safety stock factor ${factor}%: reorder points would be ${100 + factor}% of today's.`}</Muted>
    </View>
    <Grid minItem={260}>
      {sim.WAREHOUSES.map((w) => {
        const units = s.lots.filter((l) => l.wh === w.id).reduce((a, l) => a + l.qty, 0);
        return (
          <Card key={w.id} variant="outlined" onPress={() => nav.push({screen: 'warehouse', params: {id: w.id}, title: w.name})} style={{padding: 16, gap: 8, alignItems: 'center'}}>
            <Deco><CircularProgress value={Math.min(1, units / w.capacity)} size={72} accessibilityLabel={`${w.name} capacity used`} /></Deco>
            <Heading>{w.name}</Heading>
            <Muted>{`${units} of ${w.capacity.toLocaleString('en-US')} units`}</Muted>
          </Card>
        );
      })}
    </Grid>
    </>
  );
}

/* ---------- details ---------- */
export function ProductDetail({route}: {route?: unknown}) {
  const {colors} = useTheme();
  const ctl = useCtl();
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({products: x.products.filter((p) => p.sku === id), lots: x.lots.filter((l) => l.sku === id), salesOrders: x.salesOrders.filter((o) => o.status === 'picking' && o.lines.some((l) => l.sku === id))}));
  const p = s.products.find((x) => x.sku === id);
  const [sheet, setSheet] = React.useState(false);
  const [wh, setWh] = React.useState('HB');
  const [delta, setDelta] = React.useState(10);
  const [reason, setReason] = React.useState('Cycle count');
  const [color, setColor] = React.useState('primary');
  const screen = 'product';
  if (!p) return <Page screen={screen} live={false}><EmptyState variant="empty" headline="Product not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const lots = s.lots.filter((l) => l.sku === p.sku);
  const adjust = () => {
    const d = delta;
    ctl.run(screen, (x) => sim.adjustStock(x, {sku: p.sku, wh, delta: d, reason}), (r) => ({screen, msg: `Stock ${d > 0 ? '+' : ''}${d} at ${wh}`, undo: {kind: 'adjust', id: p.sku, sku: p.sku, wh, delta: d, after: sim.onHand(r.state, p.sku, wh)}}));
    setSheet(false);
  };
  const history = Array.from({length: 12}, (_, i) => Math.round(p.price * (0.96 + ((i * 7 + p.sku.length) % 9) / 100)) / 100);
  return (
    <Page screen={screen} live={false} overlay={
      <BottomSheet open={sheet} variant="modal" onDismiss={() => setSheet(false)} accessibilityLabel="Adjust stock" header={<Heading>Adjust stock</Heading>}>
        <View style={{padding: 16, gap: 12}}>
          <Select label="Warehouse" value={wh} onChange={setWh} options={sim.WAREHOUSES.map((w) => ({label: w.name, value: w.id}))} />
          <NumberStepper label="Change in units" value={delta} min={-500} max={500} step={5} onChange={setDelta} suffix={delta === 1 ? 'unit' : 'units'} />
          <Slider accessibilityLabel="Change in units" value={delta} min={-100} max={100} step={1} onValueChange={setDelta} valueText={countLabel(delta, 'unit')} />
          <TextField variant="outlined" label="Reason" value={reason} onChangeText={setReason} />
          <Button variant="filled" size="m" disabled={delta === 0} onPress={adjust}>Apply adjustment</Button>
        </View>
      </BottomSheet>}>
      <Breadcrumbs items={[{label: 'Operations', onPress: nav.back}, {label: 'Stock', onPress: nav.back}, {label: p.sku}]} />
      <Section title="Product" action={<Button variant="tonal" size="m" onPress={() => setSheet(true)}>Adjust stock</Button>}>
        <FittedText roles={['headlineSmall', 'titleLarge', 'titleMedium']} style={{color: colors.onSurface}}>{p.name}</FittedText>
        <CopyableText label="SKU" value={p.sku} />
        <Body>{`${p.sku}, ${p.cat}. Cost ${usd(p.cost)}, price ${usd(p.price)}. On hand ${sim.onHand(s, p.sku)}, free ${sim.available(s, p.sku)}, reorder at ${p.reorder}.`}</Body>
        {sim.available(s, p.sku) < p.reorder ? <Banner tone="warning">Below the reorder point. A purchase order is raised automatically.</Banner> : null}
        <Rating value={4} readOnly label="Turnover rating" />
        <RoleSwatchPicker label="Shelf label colour" value={color} onChange={setColor} roles={[{role: 'primary', name: 'Blue'}, {role: 'secondary', name: 'Grey'}, {role: 'tertiary', name: 'Rose'}, {role: 'error', name: 'Red'}]} />
      </Section>
      <Section title="Price history (illustrative sample)"><LineChart labels={history.map((_, i) => `W${i + 1}`)} series={[{label: 'Price', data: history}]} height={150} unit=" USD" title="Price" accessibilityLabel="Price over twelve weeks" /></Section>
      <Section title="Stock by lot">
        {lots.map((l) => <Muted key={l.id}>{`${l.id} at ${l.wh}: ${countLabel(l.qty, 'unit')} at ${usd(l.cost)}`}</Muted>)}
      </Section>
    </Page>
  );
}

export function OrderDetail({route}: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({salesOrders: x.salesOrders.filter((o) => o.id === id), customers: x.customers, presence: x.presence, clock: x.clock, products: x.products}));
  const o = s.salesOrders.find((x) => x.id === id);
  const [picker, setPicker] = React.useState<string | null>(null);
  const [slot, setSlot] = React.useState('');
  const screen = 'order';
  if (!o) return <Page screen={screen} live={false}><EmptyState variant="empty" headline="Order not found" body="Delivered orders are archived after a while." action={{label: 'Back', onPress: nav.back}} /></Page>;
  const step = ['new', 'picking', 'shipped', 'delivered'].indexOf(o.status);
  const slots = Array.from({length: 8}, (_, i) => ({start: isoTime(s.clock + 120 + i * 60), available: i % 3 !== 2}));
  return (
    <Page screen={screen} live={false}>
      <Breadcrumbs items={[{label: 'Operations', onPress: nav.back}, {label: 'Orders', onPress: nav.back}, {label: o.id}]} />
      <Section title={`${o.id} for ${sim.customerName(s, o.customer)}`} action={<StatusChip status={o.status} />}>
        <Stepper steps={[{label: 'New'}, {label: 'Picking'}, {label: 'Shipped'}, {label: 'Delivered'}]} active={Math.max(0, step)} />
        <Body>{`Net ${usd(o.net)}, created ${stamp(o.created)}.`}</Body>
        <DataTable title="Lines" height={200} columns={[{key: 'sku', label: 'SKU', width: 90}, {key: 'qty', label: 'Qty', render: 'number', width: 60}, {key: 'price', label: 'Price', render: 'number', currency: 'USD', width: 90}]} rows={o.lines.map((l) => ({sku: l.sku, qty: l.qty, price: l.price / 100}))} />
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Button variant="filled" size="m" disabled={step < 0 || step > 2} onPress={() => ctl.run(screen, (x) => sim.advanceOrder(x, o.id), () => ({screen, msg: `${o.id} moved on`}))}>Move to next step</Button>
          <Button variant="outlined" size="m" disabled={!sim.canTransition(o.status, 'cancelled')} onPress={() => ctl.run(screen, (x) => sim.cancelOrder(x, o.id), () => ({screen, msg: `${o.id} cancelled`}))}>Cancel order</Button>
        </View>
      </Section>
      <Section title="Pick and deliver">
        <StaffPicker staff={s.presence.map((p, i) => ({id: String(i), name: p.name, role: p.role, unavailable: p.status === 'offline' ? 'Offline' : undefined}))} selected={picker} onSelect={setPicker} />
        <TimeSlotPicker slots={slots} selected={slot} onSelect={setSlot} timeZone="UTC" locale="en-US" />
        <Muted>{slot ? `Delivery slot ${slot.slice(11, 16)} chosen${picker ? ` with ${s.presence[Number(picker)]?.name}` : ''}.` : 'Choose a slot to schedule the delivery.'}</Muted>
      </Section>
      <Timeline events={[{key: 'c', title: 'Order received', time: stamp(o.created), status: 'done'}, ...(o.shippedAt !== undefined ? [{key: 's', title: 'Shipped and invoiced', time: stamp(o.shippedAt), status: 'done' as const}] : [])]} />
    </Page>
  );
}

export function PoDetail({route}: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({purchaseOrders: x.purchaseOrders.filter((p) => p.id === id), suppliers: x.suppliers, clock: x.clock}));
  const po = s.purchaseOrders.find((x) => x.id === id);
  const [qtys, setQtys] = React.useState<number[]>([]);
  const [freight, setFreight] = React.useState<string[]>(['std']);
  const [date, setDate] = React.useState(isoDay(s.clock + 3 * 1440));
  const screen = 'po';
  if (!po) return <Page screen={screen} live={false}><EmptyState variant="empty" headline="Purchase order not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const sup = s.suppliers.find((x) => x.id === po.supplier);
  const q = po.lines.map((l, i) => Math.min(qtys[i] ?? l.qty - l.received, l.qty - l.received));
  const step = po.status === 'sent' ? 1 : po.status === 'partial' ? 2 : po.status === 'received' ? 3 : 0;
  const open = po.status === 'sent' || po.status === 'partial';
  return (
    <Page screen={screen} live={false}>
      <Breadcrumbs items={[{label: 'Operations', onPress: nav.back}, {label: 'Purchasing', onPress: nav.back}, {label: po.id}]} />
      <Section title={`${po.id} to ${sup?.name ?? po.supplier}`} action={<StatusChip status={po.status} />}>
        <Stepper steps={[{label: 'Draft'}, {label: 'Sent'}, {label: 'Part received'}, {label: 'Received'}]} active={step} />
        {po.lines.map((l, i) => (
          <View key={l.sku} style={{gap: 4}}>
            <Body>{`${l.sku}: ordered ${l.qty}, received ${l.received}, cost ${usd(l.cost)}`}</Body>
            {open && l.qty - l.received > 0 ? <NumberStepper label="Receive now" value={q[i]} min={0} max={l.qty - l.received} step={1} onChange={(v) => setQtys(po.lines.map((_, j) => (j === i ? v : q[j])))} /> : null}
          </View>
        ))}
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Button variant="filled" size="m" disabled={!open || !q.some((v) => v > 0)} onPress={() => ctl.run(screen, (x) => sim.receivePO(x, po.id, q), () => ({screen, msg: `Goods received on ${po.id}`}))}>Receive goods</Button>
          <Button variant="outlined" size="m" disabled={po.status !== 'sent'} onPress={() => ctl.run(screen, (x) => sim.cancelPO(x, po.id), () => ({screen, msg: `${po.id} cancelled`}))}>Cancel order</Button>
        </View>
      </Section>
      <Section title="Freight and date">
        <ServiceSelect services={[{id: 'std', name: 'Standard freight', minutes: 4320, price: 45}, {id: 'exp', name: 'Express freight', minutes: 1440, price: 120}]} selected={freight} onChange={setFreight} currency="USD" locale="en-US" showTotal />
        <DatePicker value={date || undefined} month={new Date(date || isoDay(s.clock)).getUTCMonth()} year={new Date(date || isoDay(s.clock)).getUTCFullYear()} locale="en-US" onChange={(sel) => setDate(sel.start ?? '')} />
        <Muted>{date ? `Expected on ${date}` : 'Pick a delivery date.'}</Muted>
      </Section>
    </Page>
  );
}

export function SupplierDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({suppliers: x.suppliers.filter((p) => p.id === id), bills: x.bills.filter((b) => b.supplier === id)}));
  const sup = s.suppliers.find((x) => x.id === id);
  const [tags, setTags] = React.useState(['Net 30', 'Preferred']);
  const [rate, setRate] = React.useState(4);
  if (!sup) return <Page screen="supplier" live={false}><EmptyState variant="empty" headline="Supplier not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const bills = s.bills.filter((b) => b.supplier === sup.id);
  return (
    <Page screen="supplier" live={false}>
      <Breadcrumbs items={[{label: 'Operations', onPress: nav.back}, {label: 'Suppliers', onPress: nav.back}, {label: sup.name}]} />
      <Section title={sup.name}>
        <Body>{`${sup.email}. Lead time ${sup.leadDays} days. Open bills ${usd(bills.reduce((a, b) => a + b.amount - b.paid, 0))}.`}</Body>
        <Rating value={rate} onChange={setRate} label="Your rating" />
        <ChipInput label="Tags" value={tags} onChange={setTags} max={6} placeholder="Add a tag" />
      </Section>
    </Page>
  );
}

export function WarehouseDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({lots: x.lots.filter((l) => l.wh === id)}));
  const w = sim.WAREHOUSES.find((x) => x.id === id);
  const [hours, setHours] = React.useState(Array.from({length: 7}, (_, i) => ({open: i < 6, intervals: [{start: '07:00', end: i === 5 ? '12:00' : '17:00'}]})));
  if (!w) return <Page screen="warehouse" live={false}><EmptyState variant="empty" headline="Site not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const lots = s.lots.filter((l) => l.wh === w.id);
  return (
    <Page screen="warehouse" live={false}>
      <Breadcrumbs items={[{label: 'Operations', onPress: nav.back}, {label: 'Sites', onPress: nav.back}, {label: w.name}]} />
      <Section title={w.name}>
        <Body>{`${countLabel(lots.length, 'lot')}, ${countLabel(lots.reduce((a, l) => a + l.qty, 0), 'unit')}, value ${usd(lots.reduce((a, l) => a + l.qty * l.cost, 0))}.`}</Body>
      </Section>
      <Section title="Opening hours"><BusinessHoursEditor value={hours} onChange={setHours} weekdays={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} /></Section>
      <Accordion items={[{key: 'lots', title: 'Lots', supporting: `${lots.length}`, content: <View>{lots.slice(0, 12).map((l) => <Muted key={l.id}>{`${l.sku}: ${l.qty} at ${usd(l.cost)}`}</Muted>)}</View>}]} />
    </Page>
  );
}

export {dayLabel};
