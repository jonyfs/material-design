import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Banner} from '../../../components/collections/Banner';
import {Dialog} from '../../../components/collections/Dialog';
import {EmptyState} from '../../../components/collections/EmptyState';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {List, ListItem} from '../../../components/collections/List';
import {Skeleton, SkeletonGroup} from '../../../components/collections/Skeleton';
import {Tooltip} from '../../../components/collections/Tooltip';
import {Accordion} from '../../../components/collections/Accordion';
import {Timeline} from '../../../components/collections/Timeline';
import {ComboChart} from '../../../components/charts/ComboChart';
import {StackedAreaChart} from '../../../components/charts/StackedAreaChart';
import {WaterfallChart} from '../../../components/charts/FunnelChart';
import {CandlestickChart, BulletChart} from '../../../components/charts/CandlestickChart';
import {DonutChart} from '../../../components/charts/DonutChart';
import {BarChart} from '../../../components/charts/BarChart';
import {LollipopChart} from '../../../components/charts/LollipopChart';
import {SearchBar} from '../../../components/expressive/SearchBar';
import {SplitButton} from '../../../components/expressive/SplitButton';
import {ButtonGroup} from '../../../components/expressive/ButtonGroup';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {Select} from '../../../components/forms/Select';
import {Switch} from '../../../components/forms/Switch';
import {TextField} from '../../../components/forms/TextField';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {Radio} from '../../../components/forms/Radio';
import {FileUpload} from '../../../components/forms/FileUpload';
import {SignaturePad} from '../../../components/forms/SignaturePad';
import {Slider} from '../../../components/forms/Slider';
import {Pagination} from '../../../components/navigation/Pagination';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {Menu} from '../../../components/navigation/Menu';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Stepper} from '../../../components/navigation/Stepper';
import {BottomSheet} from '../../../components/sheets/BottomSheet';
import {AppBarRow} from '../../../components/navigation/AppBarRow';
import {ToggleFab} from '../../../components/buttons/ToggleFab';
import {Grid, ScrubStrip, countLabel} from '../../_shared';
import {sim, useSimView, useCtl, useL, useSim, type Sim} from '../store';
import {CopyableText} from '../../../components/core/CopyableText';
import {SpokenText} from '../../../components/core/SpokenText';
import {Page, HubTabs, useTab, Section, Muted, Body, StatusChip, DataTable, Filters, Kpi, Heading} from '../ui';
import {kpis, cashCandles, dayLabels, windowLabels} from '../selectors';
import {usd, usdShort, stamp, parseCents, dayLabel, amountError, spokenUsd} from '../fmt';
import {useAppNav} from '../../_shared';

/** Invoices at or above this amount (cents) need a signature to approve. */
const SIGN_OVER = 150000;
const TABS = [{key: 'cash', label: 'Cash flow'}, {key: 'receivables', label: 'Receivables'}, {key: 'payables', label: 'Payables'}, {key: 'invoices', label: 'Invoices'}, {key: 'bank', label: 'Bank'}];

export function Finance() {
  const [tab, setTab] = useTab('finance', 'cash');
  return (
    <Page screen="finance" note>
      <HubTabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'cash' ? <Cash /> : tab === 'receivables' ? <Receivables /> : tab === 'payables' ? <Payables /> : tab === 'invoices' ? <Invoices /> : <Bank />}
    </Page>
  );
}

function Cash() {
  const s = useSim((x) => x);
  const k = kpis(s);
  const pl = sim.profitAndLoss(s);
  const candles = cashCandles(s);
  const days = dayLabels(s);
  if (s.series.cash.length < 2) {
    return <SkeletonGroup label="Loading cash flow"><Skeleton variant="rect" height={160} /><Skeleton variant="text" lines={3} /></SkeletonGroup>;
  }
  return (
    <>
      <Grid minItem={200}>
        <Kpi label="Cash and bank" value={usd(k.cash)} delta={k.cashDelta} trend={s.series.cash.map((c) => c / 100)} />
        <Kpi label="Gross profit" value={usd(pl.gross)} />
        <Kpi label="Net profit" value={usd(pl.net)} />
      </Grid>
      <Grid minItem={340}>
        <Section title="Revenue and cash by day">
          <ComboChart labels={days} bars={{label: 'Order value', data: s.daily.map((d) => d.revenue / 100)}} line={{label: 'Cost of goods', data: s.daily.map((d) => d.cogs / 100)}} height={200} barUnit=" USD" lineUnit=" USD" title="Revenue and cost" accessibilityLabel="Daily order value with cost of goods as a line" />
        </Section>
        <Section title="Profit bridge">
          <WaterfallChart height={200} steps={[{label: 'Revenue', value: pl.revenue / 100}, {label: 'Cost of goods', value: -pl.cogs / 100}, {label: 'Expenses', value: -pl.opex / 100}, {label: 'Net', value: pl.net / 100, total: true}]} title="Profit bridge" accessibilityLabel="Revenue to net profit" />
        </Section>
      </Grid>
      <Section title="Cash candles (6 steps each)">
        <CandlestickChart candles={candles} height={200} title="Cash candles" accessibilityLabel="Cash balance candles over the rolling window" />
        <ScrubStrip labels={candles.map((c) => c.label)} values={candles.map((c) => c.c)} unit="USD" per={1} />
      </Section>
      <Section title="Mix of money in and out">
        <StackedAreaChart labels={days} height={180} unit=" USD" series={[{label: 'Order value', data: s.daily.map((d) => d.revenue / 100)}, {label: 'Cost of goods', data: s.daily.map((d) => d.cogs / 100)}]} title="Order value and cost" accessibilityLabel="Stacked order value and cost" />
      </Section>
    </>
  );
}

function Receivables() {
  const nav = useAppNav();
  const s = useSim((x) => x);
  const ar = sim.receivables(s);
  const byCust = new Map<string, number>();
  for (const i of s.invoices) if (sim.isOpen(i)) byCust.set(i.customer, (byCust.get(i.customer) ?? 0) + sim.balance(i));
  const rows = [...byCust].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const open = s.invoices.filter((i) => sim.isOpen(i)).sort((a, b) => a.due - b.due).slice(0, 12);
  return (
    <>
      <Banner tone="info" icon="schedule">{`Open receivables ${usd(ar.total)} in ${countLabel(ar.buckets.reduce((a, b) => a + b.count, 0), 'invoice')}. The buckets always add up to the ledger balance.`}</Banner>
      <Grid minItem={320}>
        <Section title="Ageing">
          <DonutChart size={180} centerLabel="Open" centerValue={usdShort(ar.total)} slices={ar.buckets.filter((b) => b.amount > 0).map((b) => ({label: b.label, value: b.amount / 100}))} title="Receivables ageing" accessibilityLabel="Receivables by age bucket" />
          <BulletChart rows={ar.buckets.map((b) => ({label: b.label, value: b.amount / 100, target: ar.total / 400}))} max={Math.max(1, ar.total / 100)} unit=" USD" title="Bucket against a quarter of the total" />
        </Section>
        <Section title="Biggest balances">
          <LollipopChart rows={rows.map(([id, v]) => ({label: sim.customerName(s, id), value: v / 100}))} unit=" USD" title="Balances by customer" accessibilityLabel="Open balance by customer" />
        </Section>
      </Grid>
      <Section title="Oldest open invoices">
        {open.length === 0 ? <EmptyState variant="empty" headline="Nothing to collect" body="Every invoice is paid. New ones arrive while the demo is live." compact /> : (
          <List>
            {open.map((i) => <ListItem key={i.id} headline={`${i.id} ${sim.customerName(s, i.customer)}`} supporting={`Due ${dayLabel(i.due)}, balance ${usd(sim.balance(i))}`} trailing={<Icon name="chevron_right" />} onPress={() => nav.push({screen: 'invoice', params: {id: i.id}, title: i.id})} />)}
          </List>
        )}
      </Section>
    </>
  );
}

function Payables() {
  const ctl = useCtl();
  const nav = useAppNav();
  const s = useSim((x) => x);
  const ap = sim.payables(s);
  const bills = s.bills.filter((b) => b.amount > b.paid).slice(0, 10);
  return (
    <>
      <Grid minItem={320}>
        <Section title="Payables ageing">
          <BarChart orientation="horizontal" labels={ap.buckets.map((b) => b.label)} series={[{label: 'Owed', data: ap.buckets.map((b) => b.amount / 100)}]} height={180} unit=" USD" title="Payables ageing" accessibilityLabel="Payables by age bucket" />
          <Muted>{`Total owed ${usd(ap.total)}. Cash on hand ${usd(s.accounts['1000'])}.`}</Muted>
        </Section>
        <Section title="Open bills">
          {bills.length === 0 ? <EmptyState variant="empty" headline="No open bills" body="Bills appear when goods are received against a purchase order." compact /> : (
            <List>
              {bills.map((b) => (
                <ListItem key={b.id} headline={`${b.id} ${(s.suppliers.find((x) => x.id === b.supplier) ?? {name: b.supplier}).name}`} supporting={`Due ${dayLabel(b.due)}, open ${usd(b.amount - b.paid)}`} trailing={<Icon name="chevron_right" />}
                  onPress={() => nav.push({screen: 'bill', params: {id: b.id}, title: b.id})} />
              ))}
            </List>
          )}
          <Button variant="tonal" size="m" disabled={bills.length === 0} onPress={() => { const b = bills[0]; if (b) ctl.run('finance', (x) => sim.payBill(x, b.id), () => ({screen: 'finance', msg: `Paid ${usd(b.amount - b.paid)} on ${b.id}`})); }}>Pay the oldest bill</Button>
        </Section>
      </Grid>
    </>
  );
}

const PAGE = 6;
function Invoices() {
  const ctl = useCtl();
  const nav = useAppNav();
  const s = useSim((x) => x);
  const [status, setStatus] = React.useState('all');
  const [q, setQ] = React.useState('');
  const [sort, setSort] = React.useState('new');
  const [page, setPage] = React.useState(1);
  const [menu, setMenu] = React.useState(false);
  const rows = React.useMemo(() => {
    const t = q.trim().toLowerCase();
    let r = s.invoices.filter((i) => (status === 'all' || i.status === status) && (!t || `${i.id} ${sim.customerName(s, i.customer)}`.toLowerCase().includes(t)));
    r = [...r].sort((a, b) => (sort === 'amount' ? b.total - a.total : sort === 'due' ? a.due - b.due : b.issued - a.issued));
    return r;
  }, [s, status, q, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const drafts = s.invoices.filter((i) => i.status === 'draft');
  const approve = (id: string) => ctl.run('finance', (x) => sim.approveInvoice(x, id), () => ({screen: 'finance', msg: `Invoice ${id} approved`, undo: {kind: 'approve', id}}));
  return (
    <>
      <AppBarRow actions={[{key: 'new', label: 'Sort by amount', icon: <Icon name="sort" />, onPress: () => setSort('amount')}, {key: 'due', label: 'Sort by due date', icon: <Icon name="event" />, onPress: () => setSort('due')}, {key: 'clear', label: 'Clear filters', icon: <Icon name="filter_alt_off" />, onPress: () => { setQ(''); setStatus('all'); setSort('new'); }}]} />
      <SearchBar value={q} placeholder="Search invoices or customers" onChangeText={(v) => { setQ(v); setPage(1); }} />
      <Filters label="Invoice status" value={status} onChange={(k) => { setStatus(k); setPage(1); }} options={['all', 'draft', 'approved', 'partial', 'paid', 'void', 'refunded'].map((k) => ({key: k, label: k === 'all' ? 'All' : k}))} />
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
        <View style={{minWidth: 180, flex: 1}}><Select label="Sort by" value={sort} onChange={setSort} options={[{label: 'Newest', value: 'new'}, {label: 'Amount', value: 'amount'}, {label: 'Due date', value: 'due'}]} /></View>
        <View>
          <SplitButton label={`Approve ${drafts.length} draft${drafts.length === 1 ? '' : 's'}`} variant="tonal" open={menu} onToggle={() => setMenu(!menu)}
            onPress={() => { if (!drafts.length) ctl.say('finance', 'No drafts to approve. Turn off auto-approval in the menu to review them yourself.'); else ctl.run('finance', (x) => drafts.reduce((r, d) => { const n = sim.approveInvoice(r.state, d.id); return n.ok ? n : r; }, {ok: true, state: x} as ReturnType<typeof sim.approveInvoice>), () => ({screen: 'finance', msg: `${countLabel(drafts.length, 'invoice')} approved`})); }} />
          <Menu open={menu} onDismiss={() => setMenu(false)} accessibilityLabel="Approval options"
            options={[{key: 'one', label: 'Approve the oldest draft'}, {key: 'auto', label: s.settings.autoApprove ? 'Turn off auto-approval' : 'Turn on auto-approval'}]}
            onSelect={(k) => { setMenu(false); if (k === 'one' && drafts.length) approve(drafts[drafts.length - 1].id); else if (k === 'auto') ctl.set({sim: sim.setSetting(ctl.store.getState().sim, 'autoApprove', !s.settings.autoApprove).state}); }} />
        </View>
      </View>
      {rows.length === 0 ? <EmptyState variant="noResults" headline="No invoices match" body="Change the status or clear the search." action={{label: 'Clear filters', onPress: () => { setQ(''); setStatus('all'); }}} /> : (
        <View style={{gap: 2}}>
          {rows.slice((cur - 1) * PAGE, cur * PAGE).map((i) => (
            <SwipeableRow key={i.id} actions={[
              {key: 'approve', label: 'Approve', icon: 'check', onPress: () => approve(i.id)},
              {key: 'void', label: 'Void', icon: 'block', destructive: true, onPress: () => { ctl.run('finance', (x) => sim.voidInvoice(x, i.id), () => ({screen: 'finance', msg: `Invoice ${i.id} voided`})); }},
            ]}>
              <ListItem headline={`${i.id} ${sim.customerName(s, i.customer)}`} supporting={`${usd(i.total)}, ${i.status}, due ${dayLabel(i.due)}`} trailing={<StatusChip status={i.status} />} onPress={() => nav.push({screen: 'invoice', params: {id: i.id}, title: i.id})} />
            </SwipeableRow>
          ))}
        </View>
      )}
      <Pagination page={cur} pageCount={pages} onChange={setPage} />
      <ButtonGroup>
        <ToggleButton selected={s.settings.autoApprove} onChange={(v) => ctl.set({sim: sim.setSetting(ctl.store.getState().sim, 'autoApprove', v).state})}>Auto-approve</ToggleButton>
        <ToggleButton selected={s.settings.autoPay} onChange={(v) => ctl.set({sim: sim.setSetting(ctl.store.getState().sim, 'autoPay', v).state})}>Auto-pay</ToggleButton>
      </ButtonGroup>
    </>
  );
}

function Bank() {
  const ctl = useCtl();
  const nav = useAppNav();
  const s = useSim((x) => x);
  const [all, setAll] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const rows = s.bank.filter((b) => all || !b.matched);
  const unmatched = s.bank.filter((b) => !b.matched).length;
  return (
    <>
      <Banner tone={unmatched ? 'warning' : 'success'} title={unmatched ? `${countLabel(unmatched, 'transaction')} to reconcile` : 'Everything is reconciled'}>Open a transaction to match it, or reconcile all in one step. The month cannot close with unmatched items.</Banner>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'}}>
        <Switch accessibilityLabel="Show matched transactions" value={all} onValueChange={setAll} />
        <Body>Show matched transactions</Body>
        <Button variant="tonal" size="m" disabled={!unmatched} onPress={() => ctl.run('finance', (x) => sim.reconcileAll(x), (r) => ({screen: 'finance', msg: `${countLabel(r.count ?? 0, 'transaction')} reconciled`}))}>Reconcile all</Button>
      </View>
      <ToggleFab label="Bank tools" expanded={more} onExpandedChange={setMore} icon={<Icon name="account_balance" />} expandedIcon={<Icon name="close" />} />
      {more ? <Banner tone="info" actions={[{label: 'Reconcile all', onPress: () => ctl.run('finance', (x) => sim.reconcileAll(x), (r) => ({screen: 'finance', msg: `${countLabel(r.count ?? 0, 'transaction')} reconciled`}))}]}>Reconcile everything that arrived so far, or open a row to match it by hand.</Banner> : null}
      <DataTable title="Bank feed" height={360} onRow={(r) => nav.push({screen: 'bank', params: {id: r.id}, title: String(r.id)})}
        columns={[{key: 'id', label: 'Id', width: 90}, {key: 'when', label: 'Time', width: 150}, {key: 'kind', label: 'Direction', width: 90}, {key: 'amount', label: 'Amount', render: 'number', currency: 'USD', width: 110}, {key: 'ref', label: 'Reference', width: 100}, {key: 'state', label: 'State', width: 100}]}
        rows={rows.map((b) => ({id: b.id, when: stamp(b.at), kind: b.kind === 'in' ? 'In' : 'Out', amount: b.amount / 100, ref: b.ref, state: b.matched ? 'Matched' : 'To match'}))} />
    </>
  );
}

/* ---------- details ---------- */
function useId(route?: unknown): string { return ((route as {params?: {id?: string}} | undefined)?.params?.id) ?? ''; }

export function InvoiceDetail({route}: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const {colors} = useTheme();
  const id = useId(route);
  const s = useSimView((x) => ({invoices: x.invoices.filter((i) => i.id === id), customers: x.customers.filter((c) => c.id === x.invoices.find((i) => i.id === id)?.customer), journal: x.journal.filter((j) => j.memo.includes(id)), settings: x.settings}));
  const inv = s.invoices.find((i) => i.id === id);
  const [pay, setPay] = React.useState('');
  const [payErr, setPayErr] = React.useState<string | null>(null);
  const [sheet, setSheet] = React.useState(false);
  const [signed, setSigned] = React.useState('');
  const [refund, setRefund] = React.useState(false);
  const [tip, setTip] = React.useState(false);
  const [files, setFiles] = React.useState<{key: string; name: string; size: number; status: 'done'}[]>([]);
  const screen = 'invoice';
  if (!inv) return <Page screen={screen} live={false}><EmptyState variant="empty" headline="Invoice not found" body="It may have been archived by the demo." action={{label: 'Back', onPress: nav.back}} /></Page>;
  const step = inv.status === 'draft' ? 0 : inv.status === 'approved' ? 1 : inv.status === 'partial' ? 2 : inv.status === 'paid' || inv.status === 'refunded' ? 3 : 0;
  const bal = sim.balance(inv);
  const approve = () => { ctl.run(screen, (x) => sim.approveInvoice(x, inv.id), () => ({screen, msg: `Invoice ${inv.id} approved`, undo: {kind: 'approve', id: inv.id}})); setSheet(false); setSigned(''); };
  const needSign = inv.total >= SIGN_OVER;
  const doPay = () => {
    const c = parseCents(pay);
    const bad = amountError(pay);
    if (bad || c === null) { setPayErr(bad ?? 'Enter an amount like 125.50.'); return; }
    const r = ctl.run(screen, (x) => sim.recordPayment(x, inv.id, c), () => ({screen, msg: `Payment of ${usd(c)} recorded`}));
    setPayErr(r.ok ? null : r.error); if (r.ok) setPay('');
  };
  const entries = s.journal.filter((j) => j.memo.includes(inv.id));
  return (
    <Page screen={screen} live={false} note overlay={<>
      <BottomSheet open={sheet} variant="modal" onDismiss={() => setSheet(false)} header={<Heading>Sign to approve</Heading>}>
        <View style={{padding: 16, gap: 12}}>
          <Body>{`Invoices of ${usd(SIGN_OVER)} or more need a signature. Approving ${inv.id} for ${usd(inv.total)} posts receivables, revenue and tax.`}</Body>
          <SignaturePad label="Approver signature" height={140} onChange={setSigned} />
          <Button variant="filled" size="m" disabled={!signed} onPress={approve}>Approve and post</Button>
        </View>
      </BottomSheet>
      <Dialog open={refund} icon={<Icon name="undo" />} headline="Refund this payment?" onDismiss={() => setRefund(false)}
        actions={<><Button variant="text" size="m" onPress={() => setRefund(false)}>Cancel</Button><Button variant="filled" size="m" onPress={() => { setRefund(false); ctl.run(screen, (x) => sim.refundInvoice(x, inv.id), (r) => ({screen, msg: `Refunded ${usd(r.refund ?? 0)}`})); }}>Refund</Button></>}>
        {`The ${usd(inv.paid)} paid is returned and a credit note is posted. This cannot be undone.`}
      </Dialog></>}>
      <Breadcrumbs items={[{label: 'Finance', onPress: nav.back}, {label: 'Invoices', onPress: nav.back}, {label: inv.id}]} />
      <Section title={`${inv.id} for ${sim.customerName(s, inv.customer)}`} action={<StatusChip status={inv.status} />}>
        <Stepper steps={[{label: 'Draft'}, {label: 'Approved'}, {label: 'Part paid'}, {label: 'Paid'}]} active={step} />
        <CopyableText label="Invoice number" value={inv.id} />
        <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6}}><Body>Total</Body><SpokenText shown={usd(inv.total)} spoken={spokenUsd(inv.total)} style={{color: colors.onSurface, fontWeight: '700'}} /></View>
        <Body>{`Tax ${usd(inv.tax)}, paid ${usd(inv.paid)}, balance ${usd(bal)}. Due ${dayLabel(inv.due)}.`}</Body>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Muted>{`Sales tax ${sim.TAX_BPS / 100}%`}</Muted>
          <IconButton accessibilityLabel="About sales tax" icon={<Icon name="help" />} onPress={() => setTip(!tip)} />
        </View>
        <Tooltip open={tip} variant="rich" subhead="Sales tax" onDismiss={() => setTip(false)} placement="bottom">Tax is calculated on the net total and rounded once, to the cent.</Tooltip>
      </Section>
      <Section title="Lines">
        <DataTable title="Invoice lines" height={220} columns={[{key: 'desc', label: 'Item', width: 180}, {key: 'qty', label: 'Qty', render: 'number', width: 60}, {key: 'unit', label: 'Unit', render: 'number', currency: 'USD', width: 90}, {key: 'net', label: 'Net', render: 'number', currency: 'USD', width: 100}]}
          rows={inv.lines.map((l) => ({desc: l.desc, qty: l.qty, unit: l.unit / 100, net: l.net / 100}))} />
      </Section>
      <Section title="Actions">
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          {inv.status === 'draft' ? <Button variant="filled" size="m" onPress={() => (needSign ? setSheet(true) : approve())}>{needSign ? 'Sign and approve' : 'Approve'}</Button> : null}
          {inv.status === 'draft' || (inv.status === 'approved' && inv.paid === 0) ? <Button variant="outlined" size="m" onPress={() => ctl.run(screen, (x) => sim.voidInvoice(x, inv.id), () => ({screen, msg: `Invoice ${inv.id} voided`}))}>Void</Button> : null}
          {inv.paid > 0 && inv.refunded === 0 ? <Button variant="tonal" size="m" onPress={() => setRefund(true)}>Refund payment</Button> : null}
        </View>
        {sim.isOpen(inv) ? (
          <>
            <TextField variant="outlined" label="Payment amount" prefix="$" keyboardType="decimal-pad" value={pay} error={!!payErr} errorText={payErr ?? undefined} supporting={`Up to ${usd(bal)}`} onChangeText={(v) => { setPay(v); setPayErr(null); }} />
            <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
              <Button variant="filled" size="m" onPress={doPay}>Record payment</Button>
              <Button variant="text" size="m" onPress={() => setPay((bal / 100).toFixed(2))}>Fill the balance</Button>
            </View>
          </>
        ) : null}
      </Section>
      <Accordion items={[
        {key: 'je', title: 'Ledger impact', supporting: countLabel(entries.length, 'entry', 'entries'), content: entries.length ? <View style={{gap: 4}}>{entries.map((e) => <Muted key={e.id}>{`${e.id}: ${e.memo} (${e.lines.map((l) => `${l.acct} ${l.dr ? 'Dr' : 'Cr'} ${usd(l.dr || l.cr)}`).join(', ')})`}</Muted>)}</View> : <Muted>Nothing posted yet. Approve the invoice to post it.</Muted>},
        {key: 'files', title: 'Attachments', supporting: countLabel(files.length, 'file'), content: <FileUpload label="Attach a purchase order or a delivery note" files={files} multiple accept="application/pdf" maxSizeMB={5} onPick={() => setFiles([...files, {key: `f${files.length + 1}`, name: `delivery-note-${files.length + 1}.pdf`, size: 120000, status: 'done'}])} onRemove={(k) => setFiles(files.filter((f) => f.key !== k))} />},
        {key: 'hist', title: 'History', content: <Timeline events={[{key: 'i', title: 'Invoice created', time: stamp(inv.issued), status: 'done'}, ...(inv.approvedAt !== undefined ? [{key: 'a', title: 'Approved', time: stamp(inv.approvedAt), status: 'done' as const}] : [])]} />},
      ]} />
    </Page>
  );
}

export function BillDetail({route}: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({bills: x.bills.filter((b) => b.id === id), suppliers: x.suppliers}));
  const bill = s.bills.find((b) => b.id === id);
  const [pct, setPct] = React.useState(100);
  const screen = 'bill';
  if (!bill) return <Page screen={screen} live={false}><EmptyState variant="empty" headline="Bill not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const open = bill.amount - bill.paid;
  const amount = Math.max(1, Math.round((open * pct) / 100));
  const sup = s.suppliers.find((x) => x.id === bill.supplier);
  return (
    <Page screen={screen} live={false} note>
      <Breadcrumbs items={[{label: 'Finance', onPress: nav.back}, {label: 'Payables', onPress: nav.back}, {label: bill.id}]} />
      <Section title={`${bill.id} from ${sup?.name ?? bill.supplier}`}>
        <Body>{`Goods receipt for ${bill.po}. Amount ${usd(bill.amount)}, paid ${usd(bill.paid)}, open ${usd(open)}. Due ${dayLabel(bill.due)}.`}</Body>
        {open > 0 ? (
          <>
            <Slider value={pct} min={10} max={100} step={10} onValueChange={setPct} valueText={`${pct} percent`} />
            <Body>{`Pay ${pct}% = ${usd(amount)}`}</Body>
            <Button variant="filled" size="m" onPress={() => ctl.run(screen, (x) => sim.payBill(x, bill.id, amount), () => ({screen, msg: `Paid ${usd(amount)} on ${bill.id}`}))}>Pay now</Button>
          </>
        ) : <Banner tone="success">This bill is paid.</Banner>}
      </Section>
    </Page>
  );
}

export function BankDetail({route}: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const id = useId(route);
  const s = useSimView((x) => ({bank: x.bank.filter((b) => b.id === id), invoices: x.invoices.slice(0, 40), customers: x.customers, bills: x.bills.slice(0, 40)}));
  const t = s.bank.find((b) => b.id === id);
  const [pick, setPick] = React.useState('keep');
  const [ref, setRef] = React.useState('');
  const screen = 'bank';
  if (!t) return <Page screen={screen} live={false}><EmptyState variant="empty" headline="Transaction not found" action={{label: 'Back', onPress: nav.back}} /></Page>;
  const opts = (t.kind === 'in' ? s.invoices.map((i) => ({label: `${i.id} ${sim.customerName(s, i.customer)}`, value: i.id, supporting: usd(i.total)})) : s.bills.map((b) => ({label: b.id, value: b.id, supporting: usd(b.amount)}))).slice(0, 40);
  return (
    <Page screen={screen} live={false} note>
      <Breadcrumbs items={[{label: 'Finance', onPress: nav.back}, {label: 'Bank', onPress: nav.back}, {label: t.id}]} />
      <Section title={`${t.kind === 'in' ? 'Deposit' : 'Payment'} ${usd(t.amount)}`}>
        <Body>{`${stamp(t.at)}. Suggested match ${t.ref}. ${t.matched ? 'Already matched.' : 'Waiting to be matched.'}`}</Body>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48}}><Radio accessibilityLabel="Accept the suggestion" selected={pick === 'keep'} onSelect={() => setPick('keep')} /><Body>{`Accept the suggestion (${t.ref})`}</Body></View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48}}><Radio accessibilityLabel="Choose another document" selected={pick === 'other'} onSelect={() => setPick('other')} /><Body>Choose another document</Body></View>
        {pick === 'other' ? <Autocomplete label="Find a document" value={ref} options={opts} onChangeText={setRef} onSelect={(o) => setRef(o.label)} /> : null}
        <Button variant="filled" size="m" disabled={t.matched} onPress={() => ctl.run(screen, (x) => sim.reconcileOne(x, t.id), () => ({screen, msg: `${t.id} matched`}))}>Mark as matched</Button>
      </Section>
      <Divider />
    </Page>
  );
}

export type {Sim};
export {windowLabels};
