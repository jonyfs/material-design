import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Avatar} from '../../../components/core/Avatar';
import {Banner} from '../../../components/collections/Banner';
import {Chip} from '../../../components/collections/Chip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {CirclePackChart} from '../../../components/charts/CirclePackChart';
import {ChordChart} from '../../../components/charts/ChordChart';
import {ViolinChart, BeeswarmChart} from '../../../components/charts/ViolinChart';
import {RadarChart} from '../../../components/charts/RadarChart';
import {FunnelChart} from '../../../components/charts/FunnelChart';
import {GaugeChart} from '../../../components/charts/DonutChart';
import {Rating} from '../../../components/forms/Rating';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {TextField} from '../../../components/forms/TextField';
import {ExpressiveTextField} from '../../../components/expressive/ExpressiveTextField';
import {TimePicker} from '../../../components/expressive/TimePicker';
import {Toolbar, ToolbarDivider} from '../../../components/expressive/Toolbar';
import {DockedToolbar} from '../../../components/expressive/DockedToolbar';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Menu} from '../../../components/navigation/Menu';
import {Stepper} from '../../../components/navigation/Stepper';
import {IconButton} from '../../../components/buttons/IconButton';
import {Fab} from '../../../components/buttons/Fab';
import {VerticalFloatingToolbar} from '../../../components/expressive/VerticalFloatingToolbar';
import {Grid, useAppNav} from '../../_shared';
import {sim, useSimView, useCtl, useL, useSim} from '../store';
import {FittedText} from '../../../components/core/FittedText';
import {Page, useTab, Section, Muted, Body, DataTable} from '../ui';
import {customerTotals} from '../selectors';
import {usd, parseCents} from '../fmt';
import {LEADS, STAGES, EMPLOYEES, SKILLS} from '../data';

const useId = (route?: unknown): string => ((route as {params?: {id?: string}} | undefined)?.params?.id) ?? '';

export function People() {
  const ctl = useCtl();
  const [tab, setTab] = useTab('people', 'customers');
  return (
    <Page screen="people">
      <SegmentedButton accessibilityLabel="People views" segments={[{key: 'customers', label: 'Customers', icon: 'groups'}, {key: 'pipeline', label: 'Pipeline', icon: 'filter_alt'}, {key: 'team', label: 'Team', icon: 'badge'}]} selected={[tab]} onChange={(k) => k[0] && setTab(k[0])} />
      {tab === 'customers' ? <Customers /> : tab === 'pipeline' ? <Pipeline /> : <Team />}
      <DockedToolbar>
        <IconButton accessibilityLabel="New customer" icon={<Icon name="person_add" />} onPress={() => ctl.nav.current?.push({screen: 'customer-new', title: 'New customer'})} />
        <IconButton accessibilityLabel="Open the pipeline" icon={<Icon name="filter_alt" />} onPress={() => setTab('pipeline')} />
        <IconButton accessibilityLabel="Open the team" icon={<Icon name="badge" />} onPress={() => setTab('team')} />
      </DockedToolbar>
    </Page>
  );
}

function Customers() {
  const nav = useAppNav();
  const s = useSim((x) => x);
  const totals = customerTotals(s);
  const rows = s.customers.map((c) => ({id: c.id, name: c.name, tier: c.tier, terms: `${c.terms} days`, total: (totals.get(c.id) ?? 0) / 100, limit: c.creditLimit / 100}));
  const tiers = ['Retail', 'Trade', 'Contract'];
  const sizes = tiers.map((t) => ({label: t, data: s.invoices.filter((i) => (s.customers.find((c) => c.id === i.customer)?.tier ?? '') === t).map((i) => i.total / 100)})).map((g) => (g.data.length >= 3 ? g : {...g, data: [10, 20, 30]}));
  const cats = [...new Set(s.products.map((p) => p.cat))];
  const links = tiers.flatMap((t) => cats.map((c) => ({from: t, to: c, value: 1 + s.invoices.filter((i) => (s.customers.find((x) => x.id === i.customer)?.tier ?? '') === t && i.lines.some((l) => s.products.find((p) => p.sku === l.sku)?.cat === c)).length})));
  return (
    <>
      <Toolbar>
        <Button variant="text" size="m" icon={<Icon name="person_add" />} onPress={() => nav.push({screen: 'customer-new', title: 'New customer'})}>New customer</Button>
        <ToolbarDivider />
        <Muted>{`${s.customers.length} customers`}</Muted>
      </Toolbar>
      <DataTable title="Customers" height={360} onRow={(r) => nav.push({screen: 'customer', params: {id: r.id}, title: String(r.name)})}
        columns={[{key: 'name', label: 'Customer', width: 200}, {key: 'tier', label: 'Tier', width: 80}, {key: 'terms', label: 'Terms', width: 80}, {key: 'total', label: 'Billed', render: 'bar', currency: 'USD', width: 130}, {key: 'limit', label: 'Credit limit', render: 'number', currency: 'USD', width: 120}]} rows={rows} />
      <View style={{alignItems: 'flex-end'}}><Fab variant="secondary" icon={<Icon name="person_add" />} label="New customer" onPress={() => nav.push({screen: 'customer-new', title: 'New customer'})} /></View>
      <Grid minItem={320}>
        <Section title="Billing by customer"><CirclePackChart size={240} nodes={rows.filter((r) => r.total > 0).map((r) => ({label: String(r.name), value: r.total}))} title="Billing by customer" accessibilityLabel="Billing by customer" /></Section>
        <Section title="Tier and category"><ChordChart size={240} nodes={[...tiers, ...cats]} links={links} title="Tiers and categories" accessibilityLabel="Which tiers buy which categories" /></Section>
        <Section title="Invoice size by tier"><ViolinChart groups={sizes} labels={tiers} height={200} title="Invoice size" accessibilityLabel="Distribution of invoice size by tier" /></Section>
        <Section title="Individual invoices"><BeeswarmChart groups={sizes} labels={tiers} height={200} title="Invoices" accessibilityLabel="Beeswarm of invoices by tier" /></Section>
      </Grid>
    </>
  );
}

function Pipeline() {
  const ctl = useCtl();
  const nav = useAppNav();
  const stage = useL((x) => x.leadStage);
  const leads = LEADS.map((l) => ({...l, stage: stage[l.id] ?? l.stage}));
  const funnel = STAGES.map((label, i) => ({label, value: leads.filter((l) => l.stage >= i).length}));
  return (
    <>
      <Section title="Funnel"><FunnelChart stages={funnel} showRate height={220} title="Lead funnel" accessibilityLabel="Leads by stage" /></Section>
      <List>
        {leads.map((l) => (
          <ListItem key={l.id} headline={`${l.name} (${STAGES[l.stage]})`} supporting={`${l.contact}, expected ${usd(l.value)}`} leading={<Avatar name={l.contact} size="s" />} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'lead', params: {id: l.id}, title: l.name})} />
        ))}
      </List>
      <Button variant="tonal" size="m" onPress={() => { const l = leads.find((x) => x.stage < 4); if (l) { ctl.set({leadStage: {...stage, [l.id]: l.stage + 1}}); ctl.say('people', `${l.name} moved to ${STAGES[l.stage + 1]}`); } }}>Move the first open lead forward</Button>
    </>
  );
}

function Team() {
  const nav = useAppNav();
  const ctl = useCtl();
  const s = useSim((x) => x);
  return (
    <>
      <VerticalFloatingToolbar accessibilityLabel="Team actions">
        <IconButton accessibilityLabel="Message the team" icon={<Icon name="chat" />} onPress={() => ctl.say('people', 'Message sent to the team (simulated)')} />
        <IconButton accessibilityLabel="Schedule a shift" icon={<Icon name="event" />} onPress={() => ctl.say('people', 'Shift scheduled (simulated)')} />
      </VerticalFloatingToolbar>
      <Grid minItem={320}>
        <Section title="Skills across the team"><RadarChart axes={SKILLS} size={220} max={10} series={[{label: 'Average', data: SKILLS.map((_, i) => Math.round((EMPLOYEES.reduce((a, e) => a + e.skills[i], 0) / EMPLOYEES.length) * 10) / 10)}]} title="Team skills" accessibilityLabel="Average team skills" /></Section>
        <Section title="Employees">
          <List>
            {EMPLOYEES.map((e, i) => <ListItem key={e.id} headline={e.name} supporting={`${e.role}, ${s.presence[i]?.status ?? 'offline'}`} leading={<Avatar name={e.name} size="s" status={(s.presence[i]?.status ?? 'offline') as 'online' | 'away' | 'busy' | 'offline'} />} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'employee', params: {id: e.id}, title: e.name})} />)}
          </List>
        </Section>
      </Grid>
    </>
  );
}

export function CustomerDetail({route}: {route?: unknown}) {
  const {colors} = useTheme();
  const nav = useAppNav();
  const ctl = useCtl();
  const id = useId(route);
  const s = useSimView((x) => ({customers: x.customers.filter((c) => c.id === id), invoices: x.invoices.filter((i) => i.customer === id), salesOrders: x.salesOrders.filter((o) => o.customer === id)}));
  const c = s.customers.find((x) => x.id === id);
  const [menu, setMenu] = React.useState(false);
  const [rate, setRate] = React.useState(4);
  if (!c) return <Page screen="customer" live={false}><EmptyState variant="empty" headline="Customer not found" body="It may have been removed." action={{label: 'Back', onPress: nav.back}} /></Page>;
  const open = s.invoices.filter((i) => i.customer === c.id && sim.isOpen(i)).reduce((a, i) => a + sim.balance(i), 0);
  const used = c.creditLimit === 0 ? 100 : Math.min(100, Math.round((open / c.creditLimit) * 100));
  const invs = s.invoices.filter((i) => i.customer === c.id).slice(0, 6);
  const orders = s.salesOrders.filter((o) => o.customer === c.id).slice(0, 6);
  return (
    <Page screen="customer" live={false}>
      <Breadcrumbs items={[{label: 'People', onPress: nav.back}, {label: 'Customers', onPress: nav.back}, {label: c.name}]} />
      <Section title={c.name} action={<View><IconButton accessibilityLabel="Customer actions" icon={<Icon name="more_vert" />} onPress={() => setMenu(!menu)} />
        <Menu open={menu} onDismiss={() => setMenu(false)} accessibilityLabel="Customer actions" options={[{key: 'stmt', label: 'Send statement'}, {key: 'hold', label: 'Put on credit hold'}]} onSelect={(k) => { setMenu(false); ctl.say('customer', k === 'stmt' ? `Statement sent to ${c.email} (simulated)` : `${c.name} is on credit hold (simulated)`); }} /></View>}>
        <View style={{flexDirection: 'row', gap: 12, alignItems: 'center'}}><Avatar name={c.name} size="l" /><View style={{flexShrink: 1, flexGrow: 1, minWidth: 0}}><FittedText roles={['titleLarge', 'titleMedium', 'titleSmall']} style={{color: colors.onSurface}}>{c.name}</FittedText><Body>{`${c.email}`}</Body><Muted>{`${c.id}, ${c.tier}, terms ${c.terms} days`}</Muted></View></View>
        <Rating value={rate} onChange={setRate} label="Account health" />
        <GaugeChart value={used} min={0} max={100} size={160} unit="%" label="Credit used" accessibilityLabel={`Credit used ${used} percent`} />
        <Muted>{`Open balance ${usd(open)} of ${usd(c.creditLimit)}.`}</Muted>
      </Section>
      <Section title="Recent invoices">
        {invs.length ? <List>{invs.map((i) => <ListItem key={i.id} headline={`${i.id}, ${usd(i.total)}`} supporting={i.status} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'invoice', params: {id: i.id}, title: i.id})} />)}</List> : <Muted>No invoices yet.</Muted>}
      </Section>
      <Section title="Recent orders">
        {orders.length ? <List>{orders.map((o) => <ListItem key={o.id} headline={`${o.id}, ${usd(o.net)}`} supporting={o.status} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'order', params: {id: o.id}, title: o.id})} />)}</List> : <Muted>No orders yet.</Muted>}
      </Section>
    </Page>
  );
}

export function CustomerNew(_: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [limit, setLimit] = React.useState(5000);
  const [note, setNote] = React.useState('');
  const [err, setErr] = React.useState<string | null>(null);
  const submit = () => {
    const c = parseCents(String(limit));
    const r = ctl.run('customer-new', (x) => sim.createCustomer(x, {name, email, creditLimit: (c ?? 0)}), (res) => ({screen: 'people', msg: `Customer ${name.trim()} created`, undo: {kind: 'customer', id: res.id ?? ''}}));
    if (r.ok) { setErr(null); nav.back(); } else setErr(r.error);
  };
  return (
    <Page screen="customer-new" live={false} maxWidth={560}>
      <Breadcrumbs items={[{label: 'People', onPress: nav.back}, {label: 'New customer'}]} />
      {err ? <Banner tone="error">{err}</Banner> : null}
      <TextField variant="outlined" label="Company name" value={name} maxLength={60} required onChangeText={setName} />
      <TextField variant="outlined" label="Accounts email" value={email} keyboardType="email-address" autoCapitalize="none" supporting="Use an example.com address in this demo" onChangeText={setEmail} />
      <NumberStepper label="Credit limit" value={limit} min={0} max={100000} step={500} suffix="dollars" onChange={setLimit} />
      <ExpressiveTextField label="Notes" value={note} placeholder="Delivery instructions" supporting="Optional" onChangeText={setNote} />
      <Button variant="filled" size="m" onPress={submit}>Create customer</Button>
    </Page>
  );
}

export function EmployeeDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const ctl = useCtl();
  const id = useId(route);
  const e = EMPLOYEES.find((x) => x.id === id);
  const [t, setT] = React.useState({hour: 8, minute: 30, period: 'AM'});
  if (!e) return <Page screen="employee" live={false}><EmptyState variant="empty" headline="Employee not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  return (
    <Page screen="employee" live={false}>
      <Breadcrumbs items={[{label: 'People', onPress: nav.back}, {label: 'Team', onPress: nav.back}, {label: e.name}]} />
      <Section title={e.name}>
        <Body>{`${e.role}. Sample timesheet, Mon to Fri: ${e.hours.join(', ')} hours, ${e.hours.reduce((a, b) => a + b, 0)} total.`}</Body>
        <RadarChart axes={SKILLS} series={[{label: e.name, data: e.skills}]} size={200} max={10} title="Skills" accessibilityLabel={`Skills of ${e.name}`} />
      </Section>
      <Section title="Clock in">
        <TimePicker hour={t.hour} minute={t.minute} period={t.period as 'AM' | 'PM'} onChange={setT} onConfirm={(v) => ctl.say('employee', `Clocked in at ${v.hour}:${String(v.minute).padStart(2, '0')} ${v.period} (simulated)`)} />
      </Section>
    </Page>
  );
}

export function LeadDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const ctl = useCtl();
  const id = useId(route);
  const stage = useL((x) => x.leadStage);
  const lead = LEADS.find((x) => x.id === id);
  if (!lead) return <Page screen="lead" live={false}><EmptyState variant="empty" headline="Lead not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const st = stage[lead.id] ?? lead.stage;
  return (
    <Page screen="lead" live={false}>
      <Breadcrumbs items={[{label: 'People', onPress: nav.back}, {label: 'Pipeline', onPress: nav.back}, {label: lead.name}]} />
      <Section title={lead.name}>
        <Body>{`Contact ${lead.contact}. Expected ${usd(lead.value)}.`}</Body>
        <Stepper steps={STAGES.map((label) => ({label}))} active={st} onStepPress={(i) => ctl.set({leadStage: {...stage, [lead.id]: i}})} orientation="vertical" />
        <Chip variant="assist" label="Create customer from lead" icon="person_add" onPress={() => nav.push({screen: 'customer-new', title: 'New customer'})} />
      </Section>
    </Page>
  );
}

export {Text};
