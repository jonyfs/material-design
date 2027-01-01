import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Chip} from '../../../components/collections/Chip';
import {Dialog} from '../../../components/collections/Dialog';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Tabs} from '../../../components/navigation/Tabs';
import {Menu} from '../../../components/navigation/Menu';
import {ButtonGroup} from '../../../components/expressive/ButtonGroup';
import {DockedToolbar} from '../../../components/expressive/DockedToolbar';
import {SplitButton} from '../../../components/expressive/SplitButton';
import {ScreenScroll, SectionTitle, Grid, useAppNav, useAppState, countLabel, type Route} from '../../_shared';
import {Txt, Row, Stat, Toast} from '../kit';
import {pos, tables, itemOf, money, orderTotals, tableOf, type Order, type PosState} from '../data';

type Set = ReturnType<typeof useAppState<PosState, PosState>>[1];
const upd = (set: Set, id: string, p: Partial<Order>) => set((s: PosState) => ({orders: s.orders.map((o) => (o.id === id ? {...o, ...p} : o))}));
const STATE_LABEL: Record<string, string> = {free: 'Free', ordering: 'Ordering', cooking: 'In the kitchen', ready: 'Ready to serve', dining: 'Dining'};

export function Floor() {
  const nav = useAppNav();
  const [s, set] = useAppState<PosState, PosState>();
  const open = s.orders.filter((o) => o.status === 'open');
  const orderAt = (id: string) => open.find((o) => o.tableId === id) ?? null;
  const rows = tables.map((t) => ({t, o: orderAt(t.id), st: pos.tableState(orderAt(t.id))})).filter((r) => s.floorFilter === 'all' || r.st === s.floorFilter);
  const filters = [['all', 'All'], ['free', 'Free'], ['ordering', 'Ordering'], ['cooking', 'In the kitchen'], ['ready', 'Ready'], ['dining', 'Dining']];
  const running = open.reduce((a, o) => a + orderTotals(o).total, 0);
  return (
    <ScreenScroll maxWidth={900}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented menu and prices.</Txt>
      <Grid minItem={150}>
        <Stat label="Free tables" value={`${tables.length - open.length} of ${tables.length}`} />
        <Stat label="Open orders" value={String(open.length)} hint={`${money(running)} on the floor`} />
      </Grid>
      <Row>{filters.map(([k, l]) => <Chip key={k} variant="filter" label={l} selected={s.floorFilter === k} onPress={() => set({floorFilter: k})} />)}</Row>
      {rows.length === 0 ? <EmptyState compact variant="noResults" headline="No tables in this state" action={{label: 'Show all', onPress: () => set({floorFilter: 'all'})}} /> : (
        <Grid minItem={150}>
          {rows.map(({t, o, st}) => (
            <Card key={t.id} variant={st === 'free' ? 'outlined' : 'filled'} onPress={() => nav.push({screen: 'table', params: {id: t.id}, title: t.name})} style={{padding: 16, gap: 4, minHeight: 96}}>
              <Txt t="titleMedium">{t.name}</Txt>
              <Txt c="onSurfaceVariant">{`${t.seats} seats`}</Txt>
              <Txt t="labelLarge" c={st === 'ready' ? 'primary' : 'onSurface'}>{STATE_LABEL[st]}</Txt>
              {o ? <Txt t="bodySmall" c="onSurfaceVariant">{`${money(orderTotals(o).total)} · ${countLabel(o.guests, 'guest')}`}</Txt> : null}
            </Card>
          ))}
        </Grid>
      )}
    </ScreenScroll>
  );
}

export function TableDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set, store] = useAppState<PosState, PosState>();
  const t = tableOf(String(route.params?.id));
  const o = s.orders.find((x) => x.tableId === t.id && x.status === 'open');
  const [guests, setGuests] = React.useState(Math.min(2, t.seats));
  const seat = () => {
    // The order number comes from a counter read inside the update, and a second press finds the open order instead of making another.
    set((st: PosState) => {
      if (st.orders.some((x) => x.tableId === t.id && x.status === 'open')) return {};
      const n = st.seq.order + 1;
      return {orders: [...st.orders, {id: `o${n}`, tableId: t.id, guests, lines: [], discountPct: 0, tipPct: 15, status: 'open' as const, kitchen: 'none' as const, readyAt: null, paid: 0}], seq: {...st.seq, order: n}};
    });
    const made = store.getState().orders.find((x) => x.tableId === t.id && x.status === 'open');
    if (made) nav.replace({screen: 'order', params: {id: made.id}, title: `${t.name} order`});
  };
  return (
    <ScreenScroll maxWidth={560}>
      <Txt t="headlineSmall" role="header">{t.name}</Txt>
      <Txt c="onSurfaceVariant">{`${t.seats} seats · ${STATE_LABEL[pos.tableState(o)]}`}</Txt>
      {o ? (
        <Button variant="filled" size="m" onPress={() => nav.replace({screen: 'order', params: {id: o.id}, title: `${t.name} order`})}>Open order</Button>
      ) : (
        <>
          <NumberStepper label="Guests" min={1} max={t.seats} value={guests} onChange={setGuests} />
          <Button variant="filled" size="m" onPress={seat}>Seat party and open order</Button>
        </>
      )}
    </ScreenScroll>
  );
}

export function Orders() {
  const nav = useAppNav();
  const [s, set] = useAppState<PosState, PosState>();
  const list = s.orders.filter((o) => (s.orderTab === 'open' ? o.status === 'open' : o.status !== 'open'));
  return (
    <ScreenScroll maxWidth={720}>
      <Tabs activeKey={s.orderTab} onChange={(k) => set({orderTab: k})} tabs={[
        {key: 'open', label: `Open ${s.orders.filter((o) => o.status === 'open').length}`}, {key: 'closed', label: `Closed ${s.orders.filter((o) => o.status !== 'open').length}`}]} />
      {list.length === 0 ? <EmptyState compact variant="empty" headline={s.orderTab === 'open' ? 'No open orders' : 'No closed orders yet'} body="Seat a party from the floor to start one." action={{label: 'Go to floor', onPress: () => nav.select('floor')}} /> : list.map((o) => (
        <Card key={o.id} variant="outlined" onPress={() => nav.push({screen: 'order', params: {id: o.id}, title: `${tableOf(o.tableId).name} order`})} style={{padding: 16, gap: 2}}>
          <Txt t="titleMedium">{`${tableOf(o.tableId).name} · ${countLabel(o.guests, 'guest')}`}</Txt>
          <Txt c="onSurfaceVariant">{`${countLabel(o.lines.reduce((a, l) => a + l.qty, 0), 'item')} · ${o.status === 'open' ? STATE_LABEL[pos.tableState(o)] : o.status === 'paid' ? 'Paid' : 'Voided'}`}</Txt>
          <Txt t="titleSmall" c="primary">{money(o.status === 'paid' ? o.paid : orderTotals(o).total)}</Txt>
        </Card>
      ))}
    </ScreenScroll>
  );
}

export function OrderDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<PosState, PosState>();
  const [dlg, setDlg] = React.useState<'void' | 'split' | null>(null);
  const [payMenu, setPayMenu] = React.useState(false);
  const [parts, setParts] = React.useState(2);
  const o = s.orders.find((x) => x.id === route.params?.id);
  if (!o) return <EmptyState variant="error" headline="Order not found" action={{label: 'Go back', onPress: nav.back}} />;
  const t = tableOf(o.tableId);
  const tot = orderTotals(o);
  const live = o.status === 'open';
  const tk = s.toast && s.toast.orderId === o.id ? s.toast : null;
  const setQty = (itemId: string, qty: number) => upd(set, o.id, {lines: pos.setQty(o.lines, itemId, qty), kitchen: o.kitchen === 'served' ? 'none' : o.kitchen});
  const removeLine = (itemId: string) => {
    const index = o.lines.findIndex((l) => l.itemId === itemId);
    if (index < 0) return;
    const line = o.lines[index];
    set((st: PosState) => ({orders: st.orders.map((x) => (x.id === o.id ? {...x, lines: x.lines.filter((l) => l.itemId !== itemId)} : x)), toast: pos.replaceToast(st.toast, {kind: 'line' as const, orderId: o.id, line, index})}));
  };
  const undoLine = () => set((st: PosState) => {
    const k = st.toast;
    if (!k || k.kind !== 'line') return {};
    const cur = st.orders.find((x) => x.id === k.orderId);
    const lines = cur && cur.status === 'open' ? pos.restoreLine(cur.lines, k) : null;
    return {orders: lines ? st.orders.map((x) => (x.id === k.orderId ? {...x, lines} : x)) : st.orders, toast: null};
  });
  const fire = () => {
    if (!o.lines.length) return;
    const prep = Math.max(...o.lines.map((l) => itemOf(l.itemId)?.prep ?? 1));
    // Press handler that starts a real-time kitchen timer: the only place the clock is read.
    upd(set, o.id, {kitchen: 'cooking', readyAt: Date.now() + prep * 60000});
  };
  const pay = () => {
    if (!live || !o.lines.length) return;
    set((st: PosState) => ({orders: st.orders.map((x) => (x.id === o.id && x.status === 'open' ? {...x, status: 'paid' as const, paid: orderTotals(x).total} : x))}));
    setPayMenu(false); setDlg(null);
  };
  const doVoid = () => {
    setDlg(null);
    set((st: PosState) => ({orders: st.orders.map((x) => (x.id === o.id && x.status === 'open' ? {...x, status: 'void' as const} : x)), toast: pos.replaceToast(st.toast, {kind: 'void' as const, orderId: o.id})}));
  };
  const undoVoid = () => set((st: PosState) => {
    const k = st.toast;
    if (!k || k.kind !== 'void') return {};
    const next = pos.reopenVoid(st.orders, k.orderId);
    return {orders: next ?? st.orders, toast: null};
  });
  const shares = pos.splitBill(tot.total, parts);
  // A void can be undone only while its table is free; after that the toast says why there is no Undo.
  const reopens = o.status === 'void' && pos.reopenVoid(s.orders, o.id) !== null;
  const toastText = !tk ? null : tk.kind === 'line' ? `Removed ${itemOf(tk.line.itemId)?.name ?? 'item'}` : o.status !== 'void' ? null
    : reopens ? `Voided ${t.name} order` : `Voided ${t.name} order. The table has a new party, so it cannot be reopened.`;
  const toastUndo = !tk ? undefined : tk.kind === 'line' ? undoLine : reopens ? undoVoid : undefined;
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={640} label={live ? undefined : `${t.name} order`}>
        <Txt t="headlineSmall" role="header">{`${t.name} order`}</Txt>
        <Txt c="onSurfaceVariant">{`${live ? STATE_LABEL[pos.tableState(o)] : o.status === 'paid' ? 'Paid' : 'Voided'} · Demo data`}</Txt>
        {!live ? <Banner tone={o.status === 'paid' ? 'success' : 'warning'} title={o.status === 'paid' ? `Paid ${money(o.paid)}` : 'This order was voided'}>It is closed and cannot be edited.</Banner> : null}
        {live ? <NumberStepper label="Guests" min={1} max={20} value={o.guests} onChange={(v) => upd(set, o.id, {guests: v})} /> : null}
        <SectionTitle>Items</SectionTitle>
        {o.lines.length === 0 ? <EmptyState compact variant="empty" headline="No items yet" body="Add dishes from the menu." action={live ? {label: 'Add items', onPress: () => { set({menuOrder: o.id}); nav.select('menu'); }} : undefined} /> : o.lines.map((l) => {
          const it = itemOf(l.itemId)!;
          const row = (
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8}}>
              <View style={{flex: 1, minWidth: 0}}><Txt t="bodyLarge">{it.name}</Txt><Txt t="bodySmall" c="onSurfaceVariant">{`${money(it.price)} each · ${money(it.price * l.qty)}`}</Txt></View>
              {live ? <NumberStepper min={1} max={99} value={l.qty} onChange={(v) => setQty(l.itemId, v)} /> : <Txt t="labelLarge">{`x${l.qty}`}</Txt>}
            </View>
          );
          return live ? <SwipeableRow key={l.itemId} showMore actions={[{key: 'rm', label: `Remove ${it.name}`, icon: 'delete', destructive: true, onPress: () => removeLine(l.itemId)}]}>{row}</SwipeableRow> : <View key={l.itemId}>{row}</View>;
        })}
        {live ? <Row><Button variant="tonal" size="m" icon={<Icon name="add" />} onPress={() => { set({menuOrder: o.id}); nav.select('menu'); }}>Add items</Button></Row> : null}
        {live ? (
          <>
            <SectionTitle>Discount</SectionTitle>
            <SegmentedButton segments={[0, 10, 20].map((v) => ({key: String(v), label: v ? `${v}%` : 'None'}))} selected={[String(o.discountPct)]} onChange={(k) => k[0] && upd(set, o.id, {discountPct: Number(k[0])})} />
            <SectionTitle>Tip</SectionTitle>
            <ButtonGroup connected>{[0, 10, 15, 20].map((v) => <Button key={v} size="m" variant={o.tipPct === v ? 'filled' : 'outlined'} onPress={() => upd(set, o.id, {tipPct: v})}>{v ? `${v}%` : 'No tip'}</Button>)}</ButtonGroup>
          </>
        ) : null}
        <Divider />
        {([['Subtotal', tot.subtotal], ['Discount', -tot.discount], ['Tax', tot.tax], ['Tip', tot.tip]] as [string, number][]).map(([k, v]) => (
          <View key={k} style={{flexDirection: 'row', justifyContent: 'space-between'}}><Txt c="onSurfaceVariant">{k}</Txt><Txt>{money(v)}</Txt></View>
        ))}
        <View style={{flexDirection: 'row', justifyContent: 'space-between'}}><Txt t="titleMedium">Total</Txt><Txt t="titleMedium">{money(o.status === 'paid' ? o.paid : tot.total)}</Txt></View>
        {live ? (
          <>
            <View style={{zIndex: 5}}>
              <SplitButton label={`Pay ${money(tot.total)} by card`} variant="filled" open={payMenu} disabled={!o.lines.length} onPress={pay} onToggle={() => setPayMenu(!payMenu)} />
              <Menu open={payMenu} onDismiss={() => setPayMenu(false)} options={[{key: 'cash', label: 'Pay in cash'}, {key: 'split', label: 'Split the bill'}]}
                onSelect={(k) => { if (k === 'cash') pay(); else { setDlg('split'); setPayMenu(false); } }} />
            </View>
            <DockedToolbar>
              <IconButton icon={<Icon name="restaurant" />} accessibilityLabel="Send to kitchen" onPress={fire} />
              <IconButton icon={<Icon name="call_split" />} accessibilityLabel="Split bill" onPress={() => setDlg('split')} />
              <IconButton icon={<Icon name="block" />} accessibilityLabel="Void order" onPress={() => setDlg('void')} />
            </DockedToolbar>
            <Txt t="bodySmall" c="onSurfaceVariant">{o.kitchen === 'none' ? 'Not sent to the kitchen yet.' : 'Sent to the kitchen. See the Kitchen tab.'}</Txt>
          </>
        ) : null}
        <View style={{height: 72}} />
      </ScreenScroll>
      <Toast text={toastText} onUndo={toastUndo} onDismiss={() => set({toast: null})} />
      <Dialog open={dlg === 'void'} headline="Void this order?" onDismiss={() => setDlg(null)}
        actions={<><Button variant="text" size="m" onPress={() => setDlg(null)}>Keep order</Button><Button variant="filled" size="m" onPress={doVoid}>Void order</Button></>}>
        The table is freed and nothing is charged. You can undo this right after.
      </Dialog>
      <Dialog open={dlg === 'split'} headline="Split the bill" onDismiss={() => setDlg(null)}
        actions={<><Button variant="text" size="m" onPress={() => setDlg(null)}>Cancel</Button><Button variant="filled" size="m" disabled={!o.lines.length} onPress={pay}>{`Charge ${parts} cards`}</Button></>}>
        <View style={{gap: 8}}>
          <NumberStepper label="Guests paying" min={2} max={12} value={parts} onChange={setParts} />
          {shares.map((v, i) => <Txt key={i}>{`Guest ${i + 1}: ${money(v)}`}</Txt>)}
        </View>
      </Dialog>
    </View>
  );
}
