import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {countLabel} from '../../../../_shared';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {BarChart} from '../../../../../components/charts/BarChart';
import {useAppNav} from '../../../../_shared/AppShell';
import {useSuite} from '../../../features/suite/suite';
import {money} from '../../../features/ui/fmt';
import {Block, Tonal} from '../../../features/ui/ui';
import ownerModel from '../ownerModel';

/** Pulse: the shop in numbers. Every figure comes from the engine; the chart carries a text summary. */
export function Pulse() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const nav = useAppNav();
  const data = React.useMemo(() => (s.viewState === 'empty' ? null : ownerModel.pulse(s.ds, s.nowMs)), [s.ds, s.nowMs, s.viewState]);
  if (!data) return <EmptyPulse onReviews={() => nav.push({screen: 'reviews', title: 'Reviews'})} />;
  const k = data.kpis;
  const total = Object.values(k.byStatus).reduce((a, b) => a + b, 0);
  const done = k.byStatus.done ?? 0;
  const noShow = k.byStatus.no_show ?? 0;
  const cancelled = k.byStatus.cancelled ?? 0;
  const booked = k.byStatus.confirmed ?? 0;
  const rate = (k.noShowRateBps / 100).toFixed(1);
  const tiles: {label: string; value: string; note: string}[] = [
    {label: 'Revenue', value: money(k.revenueCents, s.currency), note: `${done} visits done`},
    {label: 'Average ticket', value: money(k.avgTicketCents, s.currency), note: 'Per done visit'},
    {label: 'Chair use', value: `${(k.utilisationBps / 100).toFixed(1)}%`, note: `${k.bookedMinutes} of ${k.availableMinutes} minutes booked`},
    {label: 'No-show rate', value: `${rate}%`, note: `${noShow} no-shows in the window`},
    {label: 'Club MRR', value: money(data.mrr.mrrCents, s.currency), note: `${data.mrr.activeCount} active members`},
  ];
  const summary = `Visits by outcome: ${done} done, ${noShow} no-show, ${cancelled} cancelled, ${booked} booked. ${total} visits in the window.`;
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 1120, alignSelf: 'center'}}>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Pulse</Text>
        <Text style={[typescale.bodyLarge, {color: colors.onSurfaceVariant}]}>{`Window ${data.window.fromDay} to ${data.window.toDay}. Demo data.`}</Text>
      </View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
        {tiles.map((t) => (
          <Tonal key={t.label} style={{flexGrow: 1, flexBasis: 200, gap: 4}}>
            <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{t.label}</Text>
            <Text accessibilityLabel={`${t.label}: ${t.value}`} style={[typescale.headlineMedium, {color: colors.onSurface}]}>{t.value}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{t.note}</Text>
          </Tonal>
        ))}
      </View>
      <Block title="Visits by outcome">
        <BarChart
          labels={['Done', 'No-show', 'Cancelled', 'Booked']}
          series={[{label: 'Visits', data: [done, noShow, cancelled, booked]}]}
          accessibilityLabel={summary}
          emptyText="No visits in this window"
        />
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{summary}</Text>
      </Block>
      <Block title="Club and past due">
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{`${countLabel(data.pastDue.clubMembers, 'club member')}, ${data.pastDue.clubSuspended} suspended. Subscription: ${data.pastDue.subscription.status.replace('_', ' ')}.`}</Text>
      </Block>
      <QuickActions onCalendar={() => nav.select('calendar')} onMoney={() => nav.select('money')} onReviews={() => nav.push({screen: 'reviews', title: 'Reviews'})} />
    </ScrollView>
  );
}

/** Shortcuts from the numbers to the work behind them. */
function QuickActions({onCalendar, onMoney, onReviews}: {onCalendar: () => void; onMoney: () => void; onReviews: () => void}) {
  const {typescale} = useTheme();
  return (
    <View accessibilityRole="toolbar" accessibilityLabel="Shortcuts" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      <Button variant="tonal" size="m" onPress={onCalendar}>Open Calendar</Button>
      <Button variant="tonal" size="m" onPress={onMoney}>Open Money</Button>
      <Button variant="tonal" size="m" onPress={onReviews}>{`Open reviews`}</Button>
      <Text style={[typescale.bodySmall, {width: '100%'}]}>Shortcuts open the matching section.</Text>
    </View>
  );
}

/** No activity yet: says so, keeps the next action. */
function EmptyPulse({onReviews}: {onReviews: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <Tonal style={{gap: 8}}>
        <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>No activity yet</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Pulse fills in once the shop has visits. Until then there is nothing to report.</Text>
      </Tonal>
      <Button variant="tonal" size="m" onPress={onReviews}>Open reviews</Button>
    </ScrollView>
  );
}
