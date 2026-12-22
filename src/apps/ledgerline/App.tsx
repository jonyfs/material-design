import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {AppShell, type AppSection, type DetailScreen} from '../_shared';
import {CommandPalette} from '../../components/navigation/CommandPalette';
import {Menu} from '../../components/navigation/Menu';
import {Dialog} from '../../components/collections/Dialog';
import {Button} from '../../components/buttons/Button';
import {Icon} from '../../components/core/Icon';
import {SideSheet} from '../../components/sheets/SideSheet';
import {List, ListItem} from '../../components/collections/List';
import {Badge} from '../../components/core/Badge';
import {Avatar} from '../../components/core/Avatar';
import {Pressable} from '../../rn';
import {CtlContext, createCtl, useCtl, useL, useDriver, sim, type Ctl, type LState} from './store';
import {Login} from './screens/Login';
import {Home} from './screens/Home';
import {Finance, InvoiceDetail, BillDetail, BankDetail} from './screens/Finance';
import {Ops, ProductDetail, OrderDetail, PoDetail, SupplierDetail, WarehouseDetail} from './screens/Ops';
import {People, CustomerDetail, CustomerNew, EmployeeDetail, LeadDetail} from './screens/People';
import {Admin, AccountDetail, EntryDetail, JournalNew, ReportDetail, UserDetail} from './screens/Admin';
import {Preferences, Tour, ActivityLog} from './screens/Misc';
import {stamp} from './fmt';

const screens: Record<string, DetailScreen> = {
  invoice: InvoiceDetail, bill: BillDetail, bank: BankDetail,
  product: ProductDetail, order: OrderDetail, po: PoDetail, supplier: SupplierDetail, warehouse: WarehouseDetail,
  customer: CustomerDetail, 'customer-new': CustomerNew, employee: EmployeeDetail, lead: LeadDetail,
  account: AccountDetail, entry: EntryDetail, 'journal-new': JournalNew, report: ReportDetail, user: UserDetail,
  preferences: Preferences, tour: Tour, activity: ActivityLog,
};

function useSections(ctl: Ctl): AppSection[] {
  return React.useMemo(() => {
    const actions = [
      {icon: 'search', label: 'Search everything', onPress: () => ctl.set({overlay: 'palette'})},
      {icon: 'notifications', label: 'Notifications', onPress: () => ctl.set({overlay: 'notifs'})},
      {icon: 'account_circle', label: 'Account menu', onPress: () => ctl.set({overlay: 'profile'})},
    ];
    return [
      {id: 'home', label: 'Home', icon: 'dashboard', screen: Home, title: 'Ledgerline', actions},
      {id: 'finance', label: 'Finance', icon: 'account_balance_wallet', screen: Finance, actions},
      {id: 'ops', label: 'Operations', icon: 'inventory_2', screen: Ops, actions},
      {id: 'people', label: 'People', icon: 'groups', screen: People, title: 'People and customers', actions},
      {id: 'admin', label: 'Admin', icon: 'admin_panel_settings', screen: Admin, title: 'Admin and accounting', actions},
    ];
  }, [ctl]);
}

function Overlays() {
  const ctl = useCtl();
  const {colors, typescale} = useTheme();
  const overlay = useL((s) => s.overlay);
  const close = () => ctl.set({overlay: 'none'});
  return (
    <>
      {overlay === 'palette' ? <PaletteLayer onClose={close} /> : null}
      {overlay === 'notifs' ? <NotifSheet onClose={close} /> : null}
      {overlay === 'profile' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Close account menu" onPress={close} style={{position: 'absolute', top: 0, bottom: 0, start: 0, end: 0}} />
      ) : null}
      {/* Always rendered, so the menu can fade out; it draws nothing while closed. */}
      <View pointerEvents="box-none" style={{position: 'absolute', top: 64, end: 8, minWidth: 240}}>
        <Menu open={overlay === 'profile'} accessibilityLabel="Account" onDismiss={close}
          options={[
            {key: 'preferences', label: 'Preferences', icon: <Icon name="tune" />},
            {key: 'tour', label: 'Help and tour', icon: <Icon name="help" />},
            {key: 'activity', label: 'Activity log', icon: <Icon name="history" />, divider: true},
            {key: 'reset', label: 'Reset demo data', icon: <Icon name="restart_alt" />},
            {key: 'logout', label: 'Sign out', icon: <Icon name="logout" />},
          ]}
          onSelect={(k) => {
            if (k === 'reset') ctl.set({overlay: 'reset'});
            else if (k === 'logout') ctl.set({overlay: 'logout'});
            else { close(); ctl.nav.current?.push({screen: k, title: k === 'preferences' ? 'Preferences' : k === 'tour' ? 'Help and tour' : 'Activity log'}); }
          }} />
      </View>
      <Dialog open={overlay === 'reset'} icon={<Icon name="restart_alt" />} headline="Reset demo data?" onDismiss={close}
        actions={<><Button variant="text" size="m" onPress={close}>Cancel</Button><Button variant="filled" size="m" onPress={() => ctl.reset()}>Reset</Button></>}>
        All orders, invoices, stock and journal entries return to the starting point. Live updates pause.
      </Dialog>
      <Dialog open={overlay === 'logout'} icon={<Icon name="logout" />} headline="Sign out?" onDismiss={close}
        actions={<><Button variant="text" size="m" onPress={close}>Stay</Button><Button variant="filled" size="m" onPress={() => ctl.set({phase: 'login', live: false, overlay: 'none', toast: null, tabs: {}, workspace: null})}>Sign out</Button></>}>
        You will return to the sign-in screen. The demo data stays in memory until you reload.
      </Dialog>
    </>
  );
}

function PaletteLayer({onClose}: {onClose: () => void}) {
  const ctl = useCtl();
  const s = useL((x) => x.sim);
  const go = (section: string, tab?: string) => () => { onClose(); if (tab) ctl.set({tabs: {...ctl.store.getState().tabs, [section]: tab}}); ctl.nav.current?.select(section); };
  const open = (screen: string, id: string, title: string) => () => { onClose(); ctl.nav.current?.push({screen, params: {id}, title}); };
  const commands = React.useMemo(() => [
    {id: 'g-home', label: 'Go to Home', group: 'Navigate', icon: 'dashboard', run: go('home', 'overview')},
    {id: 'g-room', label: 'Open the control room', group: 'Navigate', icon: 'monitor_heart', run: go('home', 'room')},
    {id: 'g-fin', label: 'Go to Finance', group: 'Navigate', icon: 'account_balance_wallet', run: go('finance', 'cash')},
    {id: 'g-inv', label: 'Invoices', group: 'Navigate', icon: 'receipt_long', run: go('finance', 'invoices')},
    {id: 'g-stock', label: 'Inventory', group: 'Navigate', icon: 'inventory_2', run: go('ops', 'inventory')},
    {id: 'g-ord', label: 'Sales orders', group: 'Navigate', icon: 'shopping_cart', run: go('ops', 'orders')},
    {id: 'g-cust', label: 'Customers', group: 'Navigate', icon: 'groups', run: go('people', 'customers')},
    {id: 'g-led', label: 'General ledger', group: 'Navigate', icon: 'menu_book', run: go('admin', 'ledger')},
    {id: 'g-close', label: 'Month-end close', group: 'Navigate', icon: 'lock', run: go('admin', 'close')},
    {id: 'a-cust', label: 'New customer', group: 'Actions', icon: 'person_add', run: () => { onClose(); ctl.nav.current?.push({screen: 'customer-new', title: 'New customer'}); }},
    {id: 'a-je', label: 'New journal entry', group: 'Actions', icon: 'edit_note', run: () => { onClose(); ctl.nav.current?.push({screen: 'journal-new', title: 'New journal entry'}); }},
    {id: 'a-burst', label: 'Simulate burst', group: 'Actions', icon: 'bolt', run: () => { onClose(); ctl.advance(24); }},
    {id: 'a-pref', label: 'Preferences', group: 'Actions', icon: 'tune', run: () => { onClose(); ctl.nav.current?.push({screen: 'preferences', title: 'Preferences'}); }},
    ...s.customers.map((c) => ({id: c.id, label: c.name, group: 'Customers', icon: 'person', keywords: `${c.id} ${c.email}`, run: open('customer', c.id, c.name)})),
    ...s.products.map((p) => ({id: p.sku, label: `${p.name} (${p.sku})`, group: 'Products', icon: 'inventory_2', keywords: p.cat, run: open('product', p.sku, p.name)})),
    ...s.invoices.slice(0, 30).map((i) => ({id: i.id, label: `Invoice ${i.id}`, group: 'Invoices', icon: 'receipt_long', keywords: sim.customerName(s, i.customer), run: open('invoice', i.id, i.id)})),
    ...s.salesOrders.slice(0, 30).map((o) => ({id: o.id, label: `Order ${o.id}`, group: 'Orders', icon: 'shopping_cart', keywords: sim.customerName(s, o.customer), run: open('order', o.id, o.id)})),
  ], []); // eslint-disable-line react-hooks/exhaustive-deps
  return <CommandPalette open onClose={onClose} commands={commands} placeholder="Search customers, products, invoices, orders and actions" />;
}

function NotifSheet({onClose}: {onClose: () => void}) {
  const ctl = useCtl();
  const list = useL((x) => x.sim.notifications);
  const unread = list.filter((n) => !n.read).length;
  return (
    <SideSheet open variant="modal" headline={`Notifications${unread ? ` (${unread} new)` : ''}`} onDismiss={onClose}
      actions={<><Button variant="text" size="m" onPress={() => ctl.set({sim: sim.markRead(ctl.store.getState().sim).state})}>Mark all read</Button><Button variant="filled" size="m" onPress={onClose}>Close</Button></>}>
      {list.length === 0 ? <Text>No notifications yet. Turn on Live to receive some.</Text> : (
        <List>
          {list.map((n) => (
            <ListItem key={n.id} headline={n.msg} supporting={`${stamp(n.at)}${n.read ? '' : ', new'}`} leading={<Avatar icon={n.kind === 'stock' ? 'inventory_2' : n.kind === 'payment' ? 'payments' : 'notifications'} size="s" />}
              trailing={n.read ? undefined : <Badge label="new" />}
              onPress={() => { ctl.set({sim: sim.markRead(ctl.store.getState().sim, n.id).state, overlay: 'none'}); if (n.target) ctl.nav.current?.push({screen: n.target.screen, params: {id: n.target.id}, title: n.target.id}); }} />
          ))}
        </List>
      )}
    </SideSheet>
  );
}

/** Collects React commit durations into `globalThis.__llRenders` when a test or a profiling session creates that array. */
const onRender = (_id: string, _phase: string, actual: number) => { const log = Reflect.get(globalThis, '__llRenders'); if (Array.isArray(log)) log.push(actual); };

function Gate({width}: {width?: number}) {
  const ctl = useCtl();
  const phase = useL((s) => s.phase);
  const sections = useSections(ctl);
  useDriver(ctl);
  if (phase !== 'app') return <Login />;
  return (
    <React.Profiler id="ledgerline" onRender={onRender}>
      <View style={{flex: 1}}>
        <AppShell name="Ledgerline" sections={sections} screens={screens} width={width} />
        <Overlays />
      </View>
    </React.Profiler>
  );
}

/** Ledgerline: a fictional wholesale distributor's ERP (Harbor & Pine Supply Co.). Everything is simulated and in memory. */
/** `start` skips the sign-in (used by focused stories and tests). */
export function LedgerlineApp({width, start}: {width?: number; start?: Partial<LState>}) {
  const ref = React.useRef<Ctl | null>(null);
  if (!ref.current) ref.current = createCtl(start);
  return <CtlContext.Provider value={ref.current}><Gate width={width} /></CtlContext.Provider>;
}
