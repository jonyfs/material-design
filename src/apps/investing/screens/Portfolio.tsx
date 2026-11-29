import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Banner} from '../../../components/collections/Banner';
import {Button} from '../../../components/buttons/Button';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {LineChart} from '../../../components/charts/LineChart';
import {LollipopChart} from '../../../components/charts/LollipopChart';
import {Grade} from '../../../components/charts/Grade';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {NeonCard} from '../../../components/futurist/NeonCard';
import {VariableHeading} from '../../../components/futurist/VariableHeading';
import {ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {Panel, ScrubStrip, Grid} from '../../energy/ui';
import {L, DEMO_NOTE, SPAN_DAYS, pct, usd, type S} from '../data';

export function Portfolio() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const total = L.portfolioValue(s);
  const rows = Object.entries(s.holdings).map(([code, qty]) => ({code, name: L.find(code).name, qty, value: Math.round(qty * L.price(code) * 100) / 100, day: Math.round(L.change(code) * 10000) / 100}));
  const sorted = L.sortRows(rows, s.sortKey, s.sortDir);
  const dayChange = L.sum(rows.map((r) => r.value * (r.day / 100) / (1 + r.day / 100)));
  const days = SPAN_DAYS[s.span];
  const curve = L.equityCurve(s, days).map((v) => Math.round(v * 100) / 100);
  const labels = curve.map((_, i) => `Day ${i + 1}`);
  const first = curve[0];
  return (
    <ScreenScroll>
      <Banner tone="info" title="Demo data">{DEMO_NOTE}</Banner>
      <NeonCard accent="primary" style={{padding: 16, gap: 8}}>
        <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>Total value (simulated)</Text>
        <VariableHeading trigger="press" style={[typescale.displaySmall, {color: colors.onSurface}]}>{usd(total)}</VariableHeading>
        <Grid minItem={120}>
          <DataReadout label="Cash" value={usd(s.cash)} size="sm" accent="secondary" />
          <DataReadout label="Today" value={usd(Math.abs(dayChange))} size="sm" trend={{direction: dayChange >= 0 ? 'up' : 'down', label: dayChange >= 0 ? 'gain' : 'loss'}} />
        </Grid>
        <View style={{flexDirection: 'row', gap: 8}}>
          <Button variant="filled" size="m" onPress={() => nav.select('trade')}>Simulate a trade</Button>
        </View>
      </NeonCard>
      <Panel title="Value over time" summary={`${s.span}: ${usd(first)} to ${usd(curve[days - 1])} (${pct((curve[days - 1] - first) / first)}). Press a block to read it.`}
        action={<View style={{flexDirection: 'row', gap: 4}}>
          {(['1W', '1M', '3M'] as const).map((k) => <ToggleButton key={k} size="xs" variant="tonal" selected={s.span === k} onChange={() => set({span: k})}>{k}</ToggleButton>)}
        </View>}>
        <LineChart series={[{label: 'Portfolio value', data: curve}]} labels={labels} height={170} area baseline="auto" title={`Portfolio value, last ${s.span}`}
          accessibilityLabel={`Simulated portfolio value over ${s.span}: from ${usd(first)} to ${usd(curve[days - 1])}`} />
        <ScrubStrip labels={labels} values={curve.map((v, i) => (i === 0 ? v : v - curve[i - 1]))} unit="change in $" per={Math.ceil(days / 6)} />
      </Panel>
      <Panel title="Today's movers" summary="Daily change of each holding, in percent.">
        <LollipopChart rows={rows.map((r) => ({label: r.code, value: r.day}))} unit="%" height={30 + rows.length * 34} title="Daily change by holding"
          accessibilityLabel={`Daily change: ${rows.map((r) => `${r.code} ${r.day} percent`).join(', ')}`} />
      </Panel>
      <Panel title="Holdings" summary="Sort by a column, press a row to open it.">
        <Grade locale="en-US" title="Holdings" sortKey={s.sortKey} sortDir={s.sortDir} onSort={(k, d) => set({sortKey: k, sortDir: d})}
          columns={[{key: 'code', label: 'Code', width: 90}, {key: 'qty', label: 'Qty', render: 'number'}, {key: 'value', label: 'Value', render: 'bar', currency: 'USD', decimals: 0}, {key: 'day', label: 'Day', render: 'number', unit: '%', decimals: 2}]}
          rows={sorted} emptyText="No holdings yet. Simulate a trade to add one." onRowPress={(r) => nav.push({screen: 'instrument', params: {code: r.code}, title: String(r.code)})} />
      </Panel>
    </ScreenScroll>
  );
}
