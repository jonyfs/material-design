import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Banner} from '../../../components/collections/Banner';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Button} from '../../../components/buttons/Button';
import {LineChart} from '../../../components/charts/LineChart';
import {DonutChart} from '../../../components/charts/DonutChart';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {GlassSurface} from '../../../components/futurist/GlassSurface';
import {Grid, ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f} from '../../_shared';
import {L, HOURS, useEnergy, type S} from '../data';
import {Panel, ScrubStrip} from '../../_shared';

export function Overview() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const e = useEnergy();
  const [s, set] = useAppState<S>();
  const state = L.budgetState(e.monthSpent, s.budget);
  const shares = L.CATEGORIES.map((c) => ({label: c, value: L.r2(L.sum(L.untilNow(L.hourlyKwh(e.devices.filter((d) => d.category === c), 0))))})).filter((x) => x.value > 0);
  const peakLabel = `${HOURS[e.peakHour]}`;
  return (
    <ScreenScroll>
      {s.alertsOn && e.peakKw > s.threshold ? (
        <Banner tone="warning" title={`Forecast load above ${s.threshold.toFixed(1)} kW`} actions={[{label: 'See alerts', onPress: () => nav.select('alerts')}]}>
          {`Expected ${e.peakKw.toFixed(2)} kW at ${peakLabel}.`}
        </Banner>
      ) : null}
      {s.plan === 'tou' && s.bannerOpen && s.alertsOn && !(e.peakKw > s.threshold) ? (
        <Banner tone="warning" title="Evening peak starts at 17:00" onDismiss={() => set({bannerOpen: false})}
          actions={[{label: 'See alerts', onPress: () => nav.select('alerts')}]}>
          {`The time-of-use plan charges ${f.money(L.rateAt('tou', 17))} per kWh until 21:00.`}
        </Banner>
      ) : null}
      <GlassSurface float intensity={40} style={{padding: 16, gap: 12}}>
        <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>Today at home</Text>
        <Grid minItem={120}>
          <DataReadout label="Now" value={e.nowKw.toFixed(2)} unit="kW" size="md" />
          <DataReadout label="Today" value={e.todayKwh.toFixed(1)} unit="kWh" size="md" accent="secondary" />
          <DataReadout label="Cost so far" value={f.money(e.todayCost)} size="md" accent="tertiary" trend={{direction: e.todayCost > e.avgDay * 0.4 ? 'up' : 'down', label: e.todayCost > e.avgDay * 0.4 ? 'ahead of the daily average' : 'behind the daily average'}} />
        </Grid>
      </GlassSurface>
      <Panel title="Load over the day" summary={`Forecast peak of ${e.peakKw.toFixed(2)} kWh at ${peakLabel}; the chart shows hours so far. Press a block to read its total.`}>
        <LineChart series={[{label: 'Load', data: e.sofar}]} labels={HOURS.slice(0, e.sofar.length)} height={160} area title="Hourly load today"
          accessibilityLabel={`Hourly load today in kilowatt hours, so far today, ${e.todayKwh} kWh in total`} />
        <ScrubStrip labels={HOURS.slice(0, e.sofar.length)} values={e.sofar} unit="kWh" per={2} />
      </Panel>
      <Panel title="Monthly budget" summary={`${f.money(e.monthSpent)} of ${f.money(s.budget)} used`}>
        <LinearProgress value={Math.min(1, e.monthSpent / s.budget)} accessibilityLabel="Monthly budget used" />
        <Text style={[typescale.bodySmall, {color: state === 'over' ? colors.error : colors.onSurfaceVariant}]}>
          {state === 'over' ? 'Over budget. Review the costs section.' : state === 'warn' ? 'More than 80 percent used.' : 'On track for the month.'}
        </Text>
        <View style={{flexDirection: 'row', gap: 8}}>
          <Button variant="tonal" size="m" onPress={() => nav.select('costs')}>Adjust budget</Button>
        </View>
      </Panel>
      <SectionTitle>Where it goes</SectionTitle>
      <Panel title="Share by category" summary="Today, kWh per category.">
        <View style={{alignItems: 'center'}}>
          <DonutChart slices={shares} size={180} centerValue={e.todayKwh.toFixed(1)} centerLabel="kWh" title="Share of today's energy by category"
            accessibilityLabel={`Energy by category today: ${shares.map((x) => `${x.label} ${x.value} kWh`).join(', ')}`} />
        </View>
      </Panel>
    </ScreenScroll>
  );
}
