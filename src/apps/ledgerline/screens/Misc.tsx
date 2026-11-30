import React from 'react';
import {View} from '../../../rn';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Switch} from '../../../components/forms/Switch';
import {Timeline} from '../../../components/collections/Timeline';
import {Pagination} from '../../../components/navigation/Pagination';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Stepper} from '../../../components/navigation/Stepper';
import {useAppNav} from '../../_shared';
import {focusNode} from '../../_shared/focus';
import {sim, useCtl, useL, useSimView, useSim} from '../store';
import {Page, Section, Muted, Body, Filters} from '../ui';
import {stamp} from '../fmt';

export function Preferences(_: {route?: unknown}) {
  const ctl = useCtl();
  const density = useL((x) => x.density);
  const fail = useL((x) => x.failLoads);
  const s = useSimView((x) => ({settings: x.settings}));
  const set = (k: 'autoApprove' | 'autoPay', v: boolean) => ctl.set({sim: sim.setSetting(ctl.store.getState().sim, k, v).state});
  return (
    <Page screen="preferences" live={false} maxWidth={620}>
      <Section title="Appearance">
        <Body>Colour theme, light or dark mode and contrast follow the Storybook toolbar. Language is English only.</Body>
        <SegmentedButton accessibilityLabel="Density" segments={[{key: 'comfortable', label: 'Comfortable'}, {key: 'compact', label: 'Compact'}]} selected={[density]} onChange={(k) => k[0] && ctl.set({density: k[0] as 'comfortable' | 'compact'})} />
        <Muted>{`Spacing between blocks is ${density === 'compact' ? 'tight' : 'relaxed'}.`}</Muted>
      </Section>
      <Section title="Loading">
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 56}}><Body>Make the next report or ledger load fail</Body><Switch accessibilityLabel="Make the next report or ledger load fail" value={fail} onValueChange={(v) => ctl.set({failLoads: v})} /></View>
        <Muted>Open Admin, Reports afterwards to see the error and its Retry button.</Muted>
      </Section>
      <Section title="Automation">
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 56}}><Body>Approve invoices automatically</Body><Switch accessibilityLabel="Approve invoices automatically" value={s.settings.autoApprove} onValueChange={(v) => set('autoApprove', v)} /></View>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 56}}><Body>Pay bills automatically when cash allows</Body><Switch accessibilityLabel="Pay bills automatically" value={s.settings.autoPay} onValueChange={(v) => set('autoPay', v)} /></View>
      </Section>
    </Page>
  );
}

const TOUR = [
  {label: 'Home', body: 'Live numbers, alerts, tasks and the control room. Use Live, speed and Simulate burst at the top of any section.'},
  {label: 'Finance', body: 'Cash flow, receivables, payables, invoices and the bank feed. Approve an invoice and watch the ledger move.'},
  {label: 'Operations', body: 'Stock, orders, purchasing, suppliers and sites. Receive a purchase order to add stock.'},
  {label: 'People', body: 'Customers, the sales pipeline and the team.'},
  {label: 'Admin', body: 'Ledger, reports, month-end close, users and settings. Search everything with the magnifier.'},
];
export function Tour(_: {route?: unknown}) {
  const ctl = useCtl();
  const nav = useAppNav();
  const step = useL((x) => x.tourStep);
  // Back disables itself on the first step. Keep focus on a valid control: move it to the step's heading, so the keyboard
  // user does not fall back to the page and a screen reader reads the step they landed on.
  const heading = React.useRef<React.ComponentRef<typeof View>>(null);
  const wentBack = React.useRef(false);
  React.useEffect(() => {
    if (wentBack.current && step === 0) focusNode(heading.current);
    wentBack.current = false;
  }, [step]);
  return (
    <Page screen="tour" live={false} maxWidth={620}>
      <Stepper steps={TOUR.map((t) => ({label: t.label}))} active={step} onStepPress={(i) => ctl.set({tourStep: i})} />
      <View ref={heading}><Section title={TOUR[step].label}><Body>{TOUR[step].body}</Body></Section></View>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="outlined" size="m" disabled={step === 0} onPress={() => { wentBack.current = true; ctl.set({tourStep: step - 1}); }}>Back</Button>
        {step < TOUR.length - 1 ? <Button variant="filled" size="m" icon={<Icon name="arrow_forward" />} onPress={() => ctl.set({tourStep: step + 1})}>Next</Button> : <Button variant="filled" size="m" onPress={() => { ctl.set({tourDone: true, tourStep: 0}); nav.back(); }}>Finish tour</Button>}
      </View>
    </Page>
  );
}

export function ActivityLog(_: {route?: unknown}) {
  const s = useSimView((x) => ({events: x.events}));
  const [kind, setKind] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const rows = s.events.filter((e) => kind === 'all' || e.kind === kind);
  const kinds = ['all', ...new Set(s.events.map((e) => e.kind))];
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  const cur = Math.min(page, pages);
  return (
    <Page screen="activity" live={false}>
      <Filters label="Event kind" value={kind} onChange={(k) => { setKind(k); setPage(1); }} options={kinds.map((k) => ({key: k, label: k}))} />
      {rows.length === 0 ? <Muted>No events yet. Turn on Live.</Muted> : <Timeline events={rows.slice((cur - 1) * 8, cur * 8).map((e) => ({key: e.id, title: e.msg, time: stamp(e.at), status: 'done' as const}))} />}
      <Pagination page={cur} pageCount={pages} onChange={setPage} compact />
    </Page>
  );
}
