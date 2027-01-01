import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Banner} from '../../../components/collections/Banner';
import {Dialog} from '../../../components/collections/Dialog';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {Timeline} from '../../../components/collections/Timeline';
import {Chip} from '../../../components/collections/Chip';
import {DonutChart} from '../../../components/charts/DonutChart';
import {SankeyChart} from '../../../components/charts/FunnelChart';
import {StepLineChart} from '../../../components/charts/StackedAreaChart';
import {Checkbox} from '../../../components/forms/Checkbox';
import {Radio} from '../../../components/forms/Radio';
import {Switch} from '../../../components/forms/Switch';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {PasswordField} from '../../../components/forms/PasswordField';
import {ChipInput} from '../../../components/forms/ChipInput';
import {BusinessHoursEditor} from '../../../components/forms/BusinessHoursEditor';
import {DatePicker} from '../../../components/expressive/DatePicker';
import {ExpressiveNavBar} from '../../../components/expressive/ExpressiveNavBar';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {Pagination} from '../../../components/navigation/Pagination';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Stepper} from '../../../components/navigation/Stepper';
import {FlexibleTopAppBar} from '../../../components/navigation/FlexibleTopAppBar';
import {VerticalDragHandle} from '../../../components/navigation/VerticalDragHandle';
import {NavigationSuite} from '../../../components/navigation/NavigationSuite';
import {Grid, useAppNav, countLabel} from '../../_shared';
import {sim, useSimView, useCtl, useL, useSim} from '../store';
import {Loads, Page, useTab, Section, Muted, Body, DataTable, Filters, Heading, RoleSwatchPicker} from '../ui';
import {usd, stamp, parseCents, isoDay, dayLabel, amountError} from '../fmt';
import {ROLES, PERMS, DEFAULT_PERMS, INTEGRATIONS} from '../data';
import {PASSWORD_RULES} from './Login';

const useId = (route?: unknown): string => ((route as {params?: {id?: string}} | undefined)?.params?.id) ?? '';
const TABS = [{key: 'ledger', label: 'Ledger', icon: 'menu_book'}, {key: 'reports', label: 'Reports', icon: 'assessment'}, {key: 'close', label: 'Close', icon: 'lock'}, {key: 'users', label: 'Users', icon: 'manage_accounts'}, {key: 'settings', label: 'Settings', icon: 'settings'}];

export function Admin() {
  const [tab, setTab] = useTab('admin', 'ledger');
  return (
    <Page screen="admin" note>
      <ExpressiveNavBar accessibilityLabel="Admin sections" destinations={TABS.map((t) => ({key: t.key, label: t.label, icon: <Icon name={t.icon} />}))} activeKey={tab} onChange={setTab} />
      {tab === 'ledger' ? <Loads id="ledger"><Ledger /></Loads> : tab === 'reports' ? <Loads id="reports" skeletonHeight={220}><Reports /></Loads> : tab === 'close' ? <Close /> : tab === 'users' ? <Users /> : <Settings />}
    </Page>
  );
}

function Ledger() {
  const nav = useAppNav();
  const s = useSim((x) => x);
  const [view, setView] = React.useState('accounts');
  const [page, setPage] = React.useState(1);
  const tb = sim.trialBalance(s);
  const per = 8;
  const pages = Math.max(1, Math.ceil(s.events.length / per));
  return (
    <>
      <SegmentedButton accessibilityLabel="Ledger views" segments={[{key: 'accounts', label: 'Accounts'}, {key: 'journal', label: 'Journal'}, {key: 'audit', label: 'Audit log'}]} selected={[view]} onChange={(k) => k[0] && setView(k[0])} />
      {view === 'accounts' ? (
        <>
          <Banner tone={tb.debit === tb.credit ? 'success' : 'error'}>{`Trial balance: debits ${usd(tb.debit)} equal credits ${usd(tb.credit)}.`}</Banner>
          <DataTable title="Chart of accounts" height={340} onRow={(r) => nav.push({screen: 'account', params: {id: r.code}, title: String(r.name)})}
            columns={[{key: 'code', label: 'Code', width: 70}, {key: 'name', label: 'Account', width: 190}, {key: 'type', label: 'Type', width: 90}, {key: 'debit', label: 'Debit', render: 'number', currency: 'USD', width: 120}, {key: 'credit', label: 'Credit', render: 'number', currency: 'USD', width: 120}]}
            rows={tb.rows.map((r) => ({code: r.code, name: r.name, type: r.type, debit: r.debit / 100, credit: r.credit / 100}))} />
        </>
      ) : null}
      {view === 'journal' ? (
        <>
          <Button variant="filled" size="m" icon={<Icon name="edit_note" />} onPress={() => nav.push({screen: 'journal-new', title: 'New journal entry'})}>New entry</Button>
          <List>
            {s.journal.slice(0, 12).map((j) => <ListItem key={j.id} headline={`${j.id} ${j.memo}`} supporting={`${stamp(j.at)}, ${j.src}, ${usd(j.lines.reduce((a, l) => a + l.dr, 0))}`} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'entry', params: {id: j.id}, title: j.id})} />)}
          </List>
        </>
      ) : null}
      {view === 'audit' ? (
        <>
          <Timeline events={s.events.slice((page - 1) * per, page * per).map((e) => ({key: e.id, title: e.msg, time: stamp(e.at), icon: 'history', status: 'done' as const}))} />
          <Pagination page={Math.min(page, pages)} pageCount={pages} onChange={setPage} compact />
        </>
      ) : null}
    </>
  );
}

function Reports() {
  const nav = useAppNav();
  const s = useSim((x) => x);
  const pl = sim.profitAndLoss(s);
  const [r, setR] = React.useState('pl');
  const [h, setH] = React.useState(200);
  const bs = sim.balanceSheet(s);
  return (
    <>
      <FlexibleTopAppBar variant="medium" title="Reports" />
      <SegmentedButton accessibilityLabel="Reports" segments={[{key: 'pl', label: 'Profit and loss'}, {key: 'bs', label: 'Balance sheet'}, {key: 'cf', label: 'Cash flow'}]} selected={[r]} onChange={(k) => k[0] && setR(k[0])} />
      <Grid minItem={320}>
        <Section title={r === 'pl' ? 'Profit and loss' : r === 'bs' ? 'Balance sheet' : 'Cash flow'} action={<Button variant="text" size="m" onPress={() => nav.push({screen: 'report', params: {id: r}, title: r === 'pl' ? 'Profit and loss' : r === 'bs' ? 'Balance sheet' : 'Cash flow'})}>Open</Button>}>
          {r === 'pl' ? <ReportRows rows={[['Revenue', pl.revenue], ['Cost of goods sold', -pl.cogs], ['Gross profit', pl.gross], ['Operating expenses', -pl.opex], ['Net profit', pl.net]]} /> : null}
          {r === 'bs' ? <ReportRows rows={[['Cash and bank', bs.cash], ['Receivables', bs.receivables], ['Inventory', bs.inventory], ['Total assets', bs.assets], ['Payables', -bs.payable], ['Sales tax payable', -bs.tax], ['Equity incl. earnings', bs.equity]]} /> : null}
          {r === 'cf' ? <ReportRows rows={[['Cash received from customers', s.payments.reduce((a, p) => a + p.amount, 0)], ['Cash paid on bills', -s.bills.reduce((a, b) => a + b.paid, 0)], ['Cash now', s.accounts['1000']]]} /> : null}
          {r === 'cf' ? <Muted>Simplified summary: only the payments and bills in this demo window, not a full statement of cash flows with operating, investing and financing sections.</Muted> : null}
        </Section>
        <Section title="Where the money goes">
          <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}><VerticalDragHandle accessibilityLabel="Chart height" value={h} min={120} max={320} step={20} length={80} onValueChange={setH} /><Muted>{`Drag to resize: ${h}`}</Muted></View>
          <SankeyChart height={h} links={[{from: 'Revenue', to: 'Cost of goods', value: Math.max(1, pl.cogs / 100)}, {from: 'Revenue', to: 'Expenses', value: Math.max(1, pl.opex / 100)}, {from: 'Revenue', to: 'Profit', value: Math.max(1, pl.net / 100)}]} title="Revenue split" accessibilityLabel="Revenue split into cost, expenses and profit" />
        </Section>
        <Section title="Cash steps"><StepLineChart height={160} labels={s.series.cash.map((_, i) => String(i + 1))} series={[{label: 'Cash', data: s.series.cash.map((c) => c / 100)}]} unit=" USD" title="Cash" accessibilityLabel="Cash balance by step" /></Section>
        <Section title="Balance sheet mix"><DonutChart size={160} slices={[{label: 'Cash', value: Math.max(1, bs.cash / 100)}, {label: 'Receivables', value: Math.max(1, bs.receivables / 100)}, {label: 'Inventory', value: Math.max(1, bs.inventory / 100)}]} title="Assets" accessibilityLabel="Asset mix" /></Section>
      </Grid>
    </>
  );
}

function ReportRows({rows}: {rows: [string, number][]}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{gap: 6}}>
      {rows.map(([k, v]) => (
        <View key={k} style={{flexDirection: 'row', justifyContent: 'space-between', gap: 8}}>
          <Text style={[typescale.bodyMedium, {color: colors.onSurface, flexShrink: 1}]}>{k}</Text>
          <Text style={[typescale.bodyMedium, {color: v < 0 ? colors.error : colors.onSurface, fontVariant: ['tabular-nums']}]}>{usd(v)}</Text>
        </View>
      ))}
    </View>
  );
}

function Close() {
  const ctl = useCtl();
  const s = useSim((x) => x);
  const [confirm, setConfirm] = React.useState(false);
  const blockers = sim.closeChecklist(s);
  const step = blockers.length === 0 ? 2 : s.invoices.some((i) => i.status === 'draft') ? 0 : 1;
  return (
    <>
      <Stepper orientation="vertical" active={step} steps={[{label: 'Approve drafts', supporting: `${s.invoices.filter((i) => i.status === 'draft').length} remaining`}, {label: 'Reconcile bank', supporting: `${s.bank.filter((b) => !b.matched).length} to match`}, {label: 'Close the period', supporting: `Period ${sim.period(s) + 1}`}]} />
      {blockers.length ? <Banner tone="warning" title="Not ready to close">{blockers.join('. ')}.</Banner> : <Banner tone="success">The checklist is clean.</Banner>}
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" onPress={() => ctl.run('admin', (x) => sim.reconcileAll(x), (r) => ({screen: 'admin', msg: `${countLabel(r.count ?? 0, 'transaction')} reconciled`}))}>Reconcile bank</Button>
        <Button variant="filled" size="m" disabled={blockers.length > 0} onPress={() => setConfirm(true)}>Close the month</Button>
      </View>
      <Section title="Closed periods">{s.closes.length ? s.closes.map((c) => <Muted key={c.period}>{`Period ${c.period + 1} closed ${stamp(c.at)}, net profit ${usd(c.net)}`}</Muted>) : <Muted>No period has been closed yet.</Muted>}</Section>
      <Dialog open={confirm} icon={<Icon name="lock" />} headline="Close this month?" onDismiss={() => setConfirm(false)}
        actions={<><Button variant="text" size="m" onPress={() => setConfirm(false)}>Cancel</Button><Button variant="filled" size="m" onPress={() => { setConfirm(false); ctl.run('admin', (x) => sim.closeMonth(x), () => ({screen: 'admin', msg: 'Month closed. New entries go to the next period.'})); }}>Close month</Button></>}>
        Entries dated in this period can no longer be posted. This cannot be undone in the demo.
      </Dialog>
    </>
  );
}

function Users() {
  const ctl = useCtl();
  const nav = useAppNav();
  const perms = useL((x) => x.perms);
  const [name, setName] = React.useState('');
  const [pw, setPw] = React.useState('');
  const [role, setRole] = React.useState(ROLES[2]);
  const [tags, setTags] = React.useState<string[]>([]);
  const get = (r: string) => perms[r] ?? DEFAULT_PERMS[r];
  return (
    <>
      <Section title="Permissions by role">
        <Muted>Display only in this demo: the checkboxes record who would be allowed to do what, but no screen is restricted by them.</Muted>
        {ROLES.map((r) => (
          <View key={r} style={{gap: 4}}>
            <Heading>{r}</Heading>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 4}}>
              {PERMS.map((p, i) => (
                <View key={p} style={{flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, minWidth: 150}}>
                  <Checkbox accessibilityLabel={`${r}: ${p}`} checked={get(r)[i]} onChange={(v) => ctl.set({perms: {...perms, [r]: get(r).map((x, j) => (j === i ? v : x))}})} />
                  <Body>{p}</Body>
                </View>
              ))}
            </View>
          </View>
        ))}
      </Section>
      <Section title="Invite a user">
        <TextField variant="outlined" label="Name" value={name} onChangeText={setName} />
        {ROLES.map((r) => <View key={r} style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48}}><Radio accessibilityLabel={r} selected={role === r} onSelect={() => setRole(r)} /><Body>{r}</Body></View>)}
        <ChipInput label="Teams" value={tags} onChange={setTags} placeholder="Add a team" max={4} />
        <PasswordField label="Temporary password" mode="new" value={pw} rules={PASSWORD_RULES} onChangeText={setPw} />
        <Button variant="filled" size="m" onPress={() => (name.trim() && PASSWORD_RULES.every((r) => r.test(pw)) ? (ctl.say('admin', `${name.trim()} invited as ${role} (simulated)`), setName(''), setPw('')) : ctl.say('admin', 'Enter a name and a password that meets every rule.'))}>Send invite</Button>
      </Section>
      <List>{ROLES.map((r) => <ListItem key={r} headline={r} supporting="Open the role" trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'user', params: {id: r}, title: r})} />)}</List>
    </>
  );
}

function Settings() {
  const ctl = useCtl();
  const nav = useAppNav();
  const integ = useL((x) => x.integrations);
  const profile = useL((x) => x.profile);
  const s = useSim((x) => x);
  const [day, setDay] = React.useState(isoDay(s.clock));
  const [suite, setSuite] = React.useState('a');
  return (
    <>
      <Section title="Integrations">
        {INTEGRATIONS.map((i) => (
          <View key={i.key} style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 56}}>
            <View style={{flexShrink: 1}}><Body>{i.name}</Body><Muted>{i.note}</Muted></View>
            <Switch accessibilityLabel={i.name} value={!!integ[i.key]} onValueChange={(v) => { ctl.set({integrations: {...integ, [i.key]: v}}); ctl.say('admin', `${i.name} ${v ? 'connected' : 'disconnected'} (simulated)`); }} />
          </View>
        ))}
      </Section>
      <Section title="Company opening hours"><BusinessHoursEditor value={profile.hours} weekdays={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} onChange={(h) => ctl.set({profile: {...profile, hours: h}})} /></Section>
      <Section title="Brand colour">
        <RoleSwatchPicker label="Accent for printed documents" value={profile.color} onChange={(c) => ctl.set({profile: {...profile, color: c}})} roles={[{role: 'primary', name: 'Blue'}, {role: 'secondary', name: 'Grey'}, {role: 'tertiary', name: 'Rose'}]} />
      </Section>
      <Section title="Statement date"><DatePicker value={day || undefined} month={new Date(day || isoDay(s.clock)).getUTCMonth()} year={new Date(day || isoDay(s.clock)).getUTCFullYear()} locale="en-US" onChange={(sel) => setDay(sel.start ?? '')} /><Muted>{day ? `Statements are cut on ${day}.` : 'Pick a statement date.'}</Muted></Section>
      <Section title="Navigation preview"><NavigationSuite accessibilityLabel="Preview sections" destinations={[{key: 'a', label: 'Home', icon: <Icon name="dashboard" />}, {key: 'b', label: 'Finance', icon: <Icon name="account_balance_wallet" />}, {key: 'c', label: 'Admin', icon: <Icon name="admin_panel_settings" />}]} activeKey={suite} onChange={setSuite} width={320} height={220}><Body>{`Selected: ${suite}`}</Body></NavigationSuite></Section>
      <Button variant="tonal" size="m" icon={<Icon name="tune" />} onPress={() => nav.push({screen: 'preferences', title: 'Preferences'})}>Open preferences</Button>
      <Chip variant="assist" label="Reset demo data" icon="restart_alt" onPress={() => ctl.set({overlay: 'reset'})} />
    </>
  );
}

/* ---------- details ---------- */
export function AccountDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({accounts: x.accounts, journal: x.journal.filter((j) => j.lines.some((l) => l.acct === id))}));
  const a = sim.ACCOUNTS.find((x) => x.code === id);
  if (!a) return <Page screen="account" live={false}><EmptyState variant="empty" headline="Account not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const lines = s.journal.filter((j) => j.lines.some((l) => l.acct === a.code)).slice(0, 20);
  return (
    <Page screen="account" live={false} note>
      <Breadcrumbs items={[{label: 'Admin', onPress: nav.back}, {label: 'Ledger', onPress: nav.back}, {label: a.code}]} />
      <Section title={`${a.code} ${a.name}`}><Body>{`Balance ${usd(s.accounts[a.code])} (${a.type}). Debits are positive.`}</Body></Section>
      <List>{lines.map((j) => { const l = j.lines.filter((x) => x.acct === a.code); return <ListItem key={j.id} headline={`${j.id} ${j.memo}`} supporting={`${stamp(j.at)}, ${l.map((x) => (x.dr ? `Dr ${usd(x.dr)}` : `Cr ${usd(x.cr)}`)).join(', ')}`} onPress={() => nav.push({screen: 'entry', params: {id: j.id}, title: j.id})} />; })}</List>
    </Page>
  );
}

export function EntryDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({journal: x.journal.filter((j) => j.id === id)}));
  const j = s.journal.find((x) => x.id === id);
  if (!j) return <Page screen="entry" live={false}><EmptyState variant="empty" headline="Entry not found" body="Only the latest 60 entries are kept in this demo." action={{label: 'Back', onPress: nav.back}} /></Page>;
  return (
    <Page screen="entry" live={false} note>
      <Breadcrumbs items={[{label: 'Admin', onPress: nav.back}, {label: 'Journal', onPress: nav.back}, {label: j.id}]} />
      <Section title={`${j.id} ${j.memo}`}>
        <Muted>{`${stamp(j.at)}, source ${j.src}, period ${j.period + 1}`}</Muted>
        <DataTable title="Lines" height={200} columns={[{key: 'acct', label: 'Account', width: 90}, {key: 'dr', label: 'Debit', render: 'number', currency: 'USD', width: 120}, {key: 'cr', label: 'Credit', render: 'number', currency: 'USD', width: 120}]} rows={j.lines.map((l) => ({acct: l.acct, dr: l.dr / 100, cr: l.cr / 100}))} />
      </Section>
    </Page>
  );
}

export function JournalNew(_: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const s = useSimView((x) => ({accounts: x.accounts, closedThrough: x.closedThrough, clock: x.clock}));
  const [memo, setMemo] = React.useState('');
  const [a, setA] = React.useState('6000');
  const [b, setB] = React.useState('1000');
  const [amt, setAmt] = React.useState('');
  const [err, setErr] = React.useState<string | null>(null);
  const opts = sim.ACCOUNTS.filter((x) => !['1100', '1200', '2000'].includes(x.code)).map((x) => ({label: `${x.code} ${x.name}`, value: x.code}));
  const cents = parseCents(amt);
  const post = () => {
    const bad = amountError(amt);
    if (bad || cents === null) { setErr(bad ?? 'Enter an amount like 250.00.'); return; }
    const r = ctl.run('journal-new', (x) => sim.postJournal(x, {memo, lines: [{acct: a, dr: cents}, {acct: b, cr: cents}]}), (res) => ({screen: 'admin', msg: `Entry ${res.id} posted`}));
    if (r.ok) nav.back(); else setErr(r.error);
  };
  return (
    <Page screen="journal-new" live={false} note maxWidth={560}>
      <Breadcrumbs items={[{label: 'Admin', onPress: nav.back}, {label: 'New journal entry'}]} />
      {err ? <Banner tone="error">{err}</Banner> : null}
      <TextField variant="outlined" label="Memo" value={memo} maxLength={120} onChangeText={setMemo} />
      <Select label="Debit account" value={a} options={opts} onChange={setA} />
      <Select label="Credit account" value={b} options={opts} onChange={setB} />
      <TextField variant="outlined" label="Amount" prefix="$" keyboardType="decimal-pad" value={amt} onChangeText={(v) => { setAmt(v); setErr(null); }} supporting="Debits always equal credits here" />
      <Muted>{`Cash available ${usd(s.accounts['1000'])}. Period ${sim.period(s) + 1}${s.closedThrough >= 0 ? `, closed through ${s.closedThrough + 1}` : ''}. Receivables, inventory and payables are posted by their own screens.`}</Muted>
      <Button variant="filled" size="m" onPress={post}>Post entry</Button>
    </Page>
  );
}

export function ReportDetail({route}: {route?: unknown}) {
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({accounts: x.accounts, payments: x.payments, bills: x.bills.filter((b) => b.paid > 0), clock: x.clock}));
  const pl = sim.profitAndLoss(s);
  const bs = sim.balanceSheet(s);
  return (
    <Page screen="report" live={false} note>
      <Breadcrumbs items={[{label: 'Admin', onPress: nav.back}, {label: 'Reports', onPress: nav.back}, {label: id === 'pl' ? 'Profit and loss' : id === 'bs' ? 'Balance sheet' : 'Cash flow'}]} />
      <Section title={`As of ${dayLabel(s.clock)}`}>
        {id === 'pl' ? <ReportRows rows={[['Revenue', pl.revenue], ['Cost of goods sold', -pl.cogs], ['Gross profit', pl.gross], ['Operating expenses', -pl.opex], ['Net profit', pl.net]]} /> : null}
        {id === 'bs' ? <ReportRows rows={[['Total assets', bs.assets], ['Total liabilities', -bs.liabilities], ['Owner equity', -bs.owner], ['Current earnings', bs.earnings], ['Liabilities and equity', bs.liabilities + bs.equity]]} /> : null}
        {id === 'cf' ? <ReportRows rows={[['Cash', s.accounts['1000']], ['Receivables', s.accounts['1100']], ['Owed to suppliers', -sim.payables(s).total]]} /> : null}
        {id === 'cf' ? <Muted>Simplified summary of this demo, not a full statement of cash flows.</Muted> : null}
      </Section>
    </Page>
  );
}

export function UserDetail({route}: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const id = useId(route);
  const perms = useL((x) => x.perms);
  const [active, setActive] = React.useState(true);
  const [filter, setFilter] = React.useState('all');
  const p = perms[id] ?? DEFAULT_PERMS[id];
  if (!p) return <Page screen="user" live={false}><EmptyState variant="empty" headline="Role not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  return (
    <Page screen="user" live={false}>
      <Breadcrumbs items={[{label: 'Admin', onPress: nav.back}, {label: 'Users', onPress: nav.back}, {label: id}]} />
      <Section title={id}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Switch accessibilityLabel={`${id} is active`} value={active} onValueChange={(v) => { setActive(v); ctl.say('user', `${id} ${v ? 'enabled' : 'disabled'}`); }} /><Body>{active ? 'Role is active' : 'Role is disabled'}</Body></View>
        <Filters label="Show permissions" value={filter} onChange={setFilter} options={[{key: 'all', label: 'All'}, {key: 'on', label: 'Granted'}, {key: 'off', label: 'Not granted'}]} />
        {PERMS.map((name, i) => ({name, i})).filter(({i}) => filter === 'all' || (filter === 'on') === p[i]).map(({name, i}) => (
          <View key={name} style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48}}>
            <Checkbox accessibilityLabel={name} checked={p[i]} onChange={(v) => ctl.set({perms: {...perms, [id]: p.map((x, j) => (j === i ? v : x))}})} /><Body>{name}</Body>
          </View>
        ))}
      </Section>
    </Page>
  );
}
