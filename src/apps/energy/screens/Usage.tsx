import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Chip} from '../../../components/collections/Chip';
import {RangeSlider} from '../../../components/forms/RangeSlider';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {StackedAreaChart} from '../../../components/charts/StackedAreaChart';
import {ComboChart} from '../../../components/charts/ComboChart';
import {WaffleChart} from '../../../components/charts/WaffleChart';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Grid, ScreenScroll, useAppState, countLabel, fixtures as f} from '../../_shared';
import {L, HOURS, useEnergy, type S} from '../data';
import {Panel} from '../../_shared';

const DAY_LABELS = (n: number) => Array.from({length: n}, (_, i) => f.formatDay(f.daysFromAnchor(-(n - 1 - i))).split(',')[1].trim());

export function Usage() {
  const {colors, typescale} = useTheme();
  const e = useEnergy();
  const [s, set] = useAppState<S>();
  const cats = L.byCategory(e.devices, 0, s.hidden);
  const total = L.r2(L.sum(cats.flatMap((c) => c.data)));
  const range = L.rangeSeries(e.devices, s.range);
  const labels = s.range === 'day' ? HOURS : DAY_LABELS(range.length);
  const costs = s.range === 'day' ? range.map((v, h) => L.r2(v * L.rateAt(e.plan, h)))
    : Array.from({length: range.length}, (_, i) => L.costOf(L.hourlyKwh(e.devices, -(range.length - 1 - i)), e.plan));
  const win = L.windowKwh(e.sofar, s.hours);
  const winCost = L.r2(e.sofar.slice(s.hours[0], s.hours[1] + 1).reduce((a, v, i) => a + v * L.rateAt(e.plan, s.hours[0] + i), 0));
  const waffle = cats.map((c) => ({label: c.label, value: Math.max(0.01, L.r2(L.sum(c.data)))}));
  const toggle = (c: string) => set({hidden: s.hidden.includes(c) ? s.hidden.filter((x) => x !== c) : [...s.hidden, c]});
  return (
    <ScreenScroll>
      <SegmentedButton accessibilityLabel="Time range" segments={[{key: 'day', label: 'Day'}, {key: 'week', label: 'Week'}, {key: 'month', label: 'Month'}]}
        selected={[s.range]} onChange={(k) => k[0] && set({range: k[0] as S['range']})} />
      <Panel title={`Energy and cost, ${s.range}`} summary={`Bars are kWh, the line is cost in dollars. Total ${L.r2(L.sum(range))} kWh.`}>
        <ComboChart labels={labels} bars={{label: 'Energy', data: range}} line={{label: 'Cost', data: costs}} height={200}
          title={`Energy and cost per ${s.range === 'day' ? 'hour' : 'day'}`}
          accessibilityLabel={`Energy and cost for the ${s.range}: ${L.r2(L.sum(range))} kWh costing ${f.money(L.r2(L.sum(costs)))}`} />
      </Panel>
      <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>Categories on the chart</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {L.CATEGORIES.map((c) => <Chip key={c} variant="filter" label={c} selected={!s.hidden.includes(c)} onPress={() => toggle(c)} />)}
      </View>
      {cats.length === 0 ? (
        <EmptyState compact variant="noResults" headline="No categories selected" body="Turn at least one category on to see today's breakdown." action={{label: 'Show all', onPress: () => set({hidden: []})}} />
      ) : (
        <>
          <Panel title="Today by category" summary={`${total} kWh across ${countLabel(cats.length, 'category', 'categories')}.`}>
            <StackedAreaChart series={cats} labels={HOURS} height={200} title="Hourly energy by category, stacked"
              accessibilityLabel={`Stacked hourly energy today by category, ${total} kWh in total`} />
          </Panel>
          <Panel title="Share of energy" summary="Each square is one percent of the selected categories.">
            <WaffleChart slices={waffle} title="Share of energy by category" accessibilityLabel={`Share of energy: ${waffle.map((w) => `${w.label} ${w.value} kWh`).join(', ')}`} />
          </Panel>
        </>
      )}
      <Panel title="Inspect hours" summary={`${HOURS[s.hours[0]]} to ${HOURS[s.hours[1]]}`}>
        <RangeSlider value={s.hours} min={0} max={23} step={1} minGap={0} format={(n) => HOURS[n]} onChange={(v) => set({hours: v})} labels={['From hour', 'To hour']} />
        <Grid minItem={120}>
          <DataReadout label="Energy" value={win.toFixed(2)} unit="kWh" size="sm" />
          <DataReadout label="Cost" value={f.money(winCost)} size="sm" accent="tertiary" />
        </Grid>
      </Panel>
    </ScreenScroll>
  );
}
