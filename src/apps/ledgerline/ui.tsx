import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Banner} from '../../components/collections/Banner';
import {Button} from '../../components/buttons/Button';
import {Card} from '../../components/core/Card';
import {Chip} from '../../components/collections/Chip';
import {Icon} from '../../components/core/Icon';
import {SnackbarHost, useSnackbar} from '../../components/collections/SnackbarHost';
import {StatusPill} from '../../components/core/StatusPill';
import {LoadingState} from '../../components/collections/LoadingState';
import {Skeleton} from '../../components/collections/Skeleton';
import {SegmentedButton} from '../../components/navigation/SegmentedButton';
import {Tabs} from '../../components/navigation/Tabs';
import {Grade} from '../../components/charts/Grade';
import {BigNumberChart} from '../../components/charts/TimelineChart';
import {ColorSwatchPicker} from '../../components/forms/ColorSwatchPicker';
import {ScreenScroll, useAppNav, WithOverlay, countLabel} from '../_shared';
import {useCtl, useL, useToast, useSim, sim, deepEqual} from './store';
import {stamp} from './fmt';

export const DEMO_NOTE = 'Demo data, not real accounting or financial advice. Everything here is simulated and nothing leaves your browser.';

/** Registers the shell navigation so the app-level overlays (palette, notifications) can navigate. */
function NavBridge() {
  const nav = useAppNav();
  const ctl = useCtl();
  React.useEffect(() => { ctl.nav.current = nav; });
  React.useEffect(() => () => { ctl.nav.current = null; }, [ctl]);
  return null;
}

/** Live / Paused, speed, burst and the simulated clock. One strip, shown at the top of every section. */
export function LiveBar() {
  const ctl = useCtl();
  const compact = useAppNav().layout.sizeClass === 'compact';
  const {colors, typescale} = useTheme();
  const live = useL((s) => s.live);
  const speed = useL((s) => s.speed);
  const clock = useSim((s) => s.clock);
  const open = useSim((s) => s.salesOrders.filter((o) => o.status === 'new' || o.status === 'picking').length);
  return (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8}}>
      <Button variant={live ? 'filled' : 'tonal'} size="m" icon={<Icon name={live ? 'pause' : 'play_arrow'} />} onPress={() => ctl.setLive(!live)}>{live ? 'Live' : 'Paused'}</Button>
      <SegmentedButton accessibilityLabel="Simulation speed" segments={[{key: '1', label: '1x'}, {key: '2', label: '2x'}, {key: '4', label: '4x'}]} selected={[String(speed)]}
        onChange={(k) => k[0] && ctl.set({speed: Number(k[0]) as 1 | 2 | 4})} />
      <Button variant="outlined" size="m" icon={<Icon name="bolt" />} onPress={() => ctl.advance(24)}>{compact ? 'Burst' : 'Simulate burst'}</Button>
      <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, flexShrink: 1}]}>{`${stamp(clock)} · ${countLabel(open, 'open order')}`}</Text>
    </View>
  );
}

/** Shows the screen's own toast through the shared SnackbarHost: auto-dismiss, close, and dropped when the screen unmounts. */
function ToastBridge({screen}: {screen: string}) {
  const ctl = useCtl();
  const toast = useToast(screen);
  const snackbar = useSnackbar(screen);
  React.useEffect(() => {
    if (!toast) return;
    snackbar.show({
      id: `ll-${screen}`, message: toast.msg, priority: toast.screen === '*' ? 0 : 1, duration: toast.undo ? 9000 : 5000, showClose: true,
      action: toast.undo ? {label: 'Undo', onPress: () => ctl.undo()} : undefined,
      onDismiss: () => { if (ctl.store.getState().toast === toast) ctl.set({toast: null}); },
    });
  }, [toast]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Screen scaffold: live strip, content, the shared snackbar host, and the shell bridge. `overlay` sits above the scroller. */
export function Page({screen, children, overlay, note, maxWidth = 1100, live = true}: {screen: string; children: React.ReactNode; overlay?: React.ReactNode; note?: boolean; maxWidth?: number; live?: boolean}) {
  const density = useL((s) => s.density);
  return (
    <SnackbarHost inline>
      <WithOverlay overlay={overlay}>
        <NavBridge />
        <ToastBridge screen={screen} />
        <ScreenScroll maxWidth={maxWidth}>
          <View style={{gap: density === 'compact' ? 10 : 16}}>
            {live ? <LiveBar /> : null}
            {note ? <Banner tone="info" icon="info">{DEMO_NOTE}</Banner> : null}
            {children}
          </View>
        </ScreenScroll>
      </WithOverlay>
    </SnackbarHost>
  );
}

/** A section that loads slowly on first open (simulated): skeleton, then content, or an error with Retry. */
export function Loads({id, children, skeletonHeight = 160}: {id: string; children: React.ReactNode; skeletonHeight?: number}) {
  const ctl = useCtl();
  const fail = useL((s) => s.failLoads);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [run, setRun] = React.useState(0);
  React.useEffect(() => {
    setState('loading');
    const t = setTimeout(() => setState(ctl.store.getState().failLoads ? 'error' : 'ready'), 650);
    return () => clearTimeout(t);
  }, [id, run, fail, ctl]);
  return <LoadingState state={state} onRetry={() => { ctl.set({failLoads: false}); setRun((n) => n + 1); }} skeleton={<View style={{gap: 8}}><Skeleton variant="rect" height={skeletonHeight} /><Skeleton variant="text" lines={3} /></View>}>{children}</LoadingState>;
}

/** Hub sub-navigation: the active tab lives in the store so it survives a section switch. */
export function useTab(hub: string, fallback: string): [string, (k: string) => void] {
  const ctl = useCtl();
  const t = useL((s) => s.tabs[hub] ?? fallback);
  return [t, (k) => ctl.set({tabs: {...ctl.store.getState().tabs, [hub]: k}})];
}

export function HubTabs({tabs, active, onChange}: {tabs: {key: string; label: string}[]; active: string; onChange: (k: string) => void}) {
  return <Tabs tabs={tabs} activeKey={active} scrollable={tabs.length > 3} onChange={onChange} />;
}

export function Kpi({label, value, delta, trend, improveWhen = 'up', onPress}: {label: string; value: string; delta?: number; trend?: number[]; improveWhen?: 'up' | 'down'; onPress?: () => void}) {
  return (
    <Card variant="outlined" onPress={onPress} style={{padding: 16}}>
      <BigNumberChart label={label} value={value} delta={delta} deltaUnit="%" improveWhen={improveWhen} trend={trend} />
    </Card>
  );
}

export function Section({title, children, action}: {title: string; children: React.ReactNode; action?: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return (
    <Card variant="outlined" style={{padding: 16, gap: 10}}>
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap'}}>
        <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface, flexShrink: 1}]}>{title}</Text>
        {action}
      </View>
      {children}
    </Card>
  );
}

export function Muted({children}: {children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{children}</Text>;
}
export function Body({children}: {children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{children}</Text>;
}

/** A chip row that filters: every chip does something (selects exactly one value). */
export function Filters({options, value, onChange, label}: {options: {key: string; label: string}[]; value: string; onChange: (k: string) => void; label: string}) {
  return (
    <View accessibilityLabel={label} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      {options.map((o) => <Chip key={o.key} variant="filter" label={o.label} selected={o.key === value} onPress={() => onChange(o.key)} />)}
    </View>
  );
}

export type Col = {key: string; label: string; render?: 'text' | 'number' | 'bar' | 'heat'; currency?: string; width?: number};
/** Grade table with a title and a row handler. Money columns hold dollars (cents / 100). */
function DataTableView({title, columns, rows, onRow, height = 320}: {title: string; columns: Col[]; rows: Record<string, unknown>[]; onRow?: (row: Record<string, unknown>) => void; height?: number}) {
  const [sort, setSort] = React.useState<{key: string; dir: 'asc' | 'desc'} | null>(null);
  const sorted = React.useMemo(() => {
    if (!sort) return rows;
    const k = sort.key;
    return [...rows].sort((a, b) => { const x = a[k] as never, y = b[k] as never; return (x < y ? -1 : x > y ? 1 : 0) * (sort.dir === 'asc' ? 1 : -1); });
  }, [rows, sort]);
  return (
    <Grade locale="en-US" title={title} columns={columns} rows={sorted} height={height} sortKey={sort?.key} sortDir={sort?.dir} onSort={(key, dir) => setSort({key, dir})} onRowPress={onRow ? (r) => onRow(r) : undefined} />
  );
}

/** Re-renders only when the rows, columns, title or height change (a tick that leaves the table alone costs nothing). */
export const DataTable = React.memo(DataTableView, (a, b) => a.title === b.title && a.height === b.height && deepEqual(a.columns, b.columns) && deepEqual(a.rows, b.rows));

/** A read-only status pill (plain text, not pressable). */
export function StatusChip({status}: {status: string}) {
  const tone = ({approved: 'info', partial: 'warning', paid: 'success', delivered: 'success', received: 'success', shipped: 'info', picking: 'warning', void: 'error', cancelled: 'error', refunded: 'error'} as Record<string, 'neutral' | 'success' | 'warning' | 'error' | 'info'>)[status] ?? 'neutral';
  const icon = ({approved: 'check_circle', paid: 'paid', delivered: 'done_all', received: 'inventory_2', shipped: 'local_shipping', void: 'block', cancelled: 'cancel', refunded: 'undo', draft: 'edit_note'} as Record<string, string>)[status];
  return <StatusPill tone={tone} label={status.charAt(0).toUpperCase() + status.slice(1)} icon={icon} />;
}

export const badgeFor = (n: number) => (n > 99 ? 99 : n);
export const orderOpenCount = (s: ReturnType<typeof sim.createState>) => s.salesOrders.filter((o) => o.status === 'new' || o.status === 'picking').length;

/** Themed heading text (colour from the theme, so it stays readable in dark and high contrast). */
export function Heading({children}: {children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>{children}</Text>;
}

type SwatchRole = 'primary' | 'secondary' | 'tertiary' | 'error';
/** A colour picker over theme roles. The choice is stored as the role, so it follows the theme and dark mode; the
    picker gets the role's colour, because a role name such as 'primary' is not a CSS colour and drew a transparent dot.
    Roles that resolve to one colour in this theme (the monochrome and fidelity variants do it at some contrast levels)
    share one swatch: the picker keys and checks swatches by colour, so two would both show checked, and picking the
    second stored the first role. The shared swatch stands for the stored role when it is one of them. */
export function RoleSwatchPicker({label, value, onChange, roles}: {label: string; value: string; onChange: (role: SwatchRole) => void; roles: {role: SwatchRole; name: string}[]}) {
  const {colors} = useTheme();
  const shown: {role: SwatchRole; name: string}[] = [];
  for (const r of roles) {
    const i = shown.findIndex((x) => colors[x.role] === colors[r.role]);
    if (i < 0) shown.push(r);
    else if (r.role === value) shown[i] = r;
  }
  const known = roles.find((r) => r.role === value);
  return (
    <ColorSwatchPicker label={label} value={known ? colors[known.role] : undefined}
      onChange={(c) => { const r = shown.find((x) => colors[x.role] === c); if (r) onChange(r.role); }}
      swatches={shown.map((r) => ({value: colors[r.role], name: r.name}))} />
  );
}
