import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {Banner} from '../../../components/collections/Banner';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {RangeSlider} from '../../../components/forms/RangeSlider';
import {ScatterChart} from '../../../components/charts/ScatterChart';
import {Grade} from '../../../components/charts/Grade';
import {CommandPalette} from '../../../components/navigation/CommandPalette';
import {ScreenScroll, useAppNav, useAppState, countLabel} from '../../_shared';
import {Panel, WithOverlay} from '../../_shared';
import {L, DEMO_NOTE, ret90, volatility, type S} from '../data';

export function Markets() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const rows = L.INSTRUMENTS.map((i) => ({code: i.code, name: i.name, sector: i.sector, price: L.price(i.code), day: Math.round(L.change(i.code) * 10000) / 100, ret: Math.round(ret90(i.code) * 1000) / 10, vol: Math.round(volatility(i.code) * 1000) / 10}))
    .filter((r) => (s.sector === 'All' || r.sector === s.sector) && r.price >= s.priceBand[0] && r.price <= s.priceBand[1]);
  const sorted = L.sortRows(rows, s.mKey, s.mDir);
  const open = (code: string) => nav.push({screen: 'instrument', params: {code}, title: code});
  const commands = [
    {id: 'go-trade', label: 'Open the trade ticket', group: 'Go to', icon: 'swap_horiz', run: () => nav.select('trade')},
    {id: 'go-watch', label: 'Open the watchlist', group: 'Go to', icon: 'star', run: () => nav.select('watchlist')},
    {id: 'go-act', label: 'Open activity', group: 'Go to', icon: 'history', run: () => nav.select('activity')},
    {id: 'reset', label: 'Reset market filters', group: 'Markets', icon: 'filter_alt_off', run: () => set({sector: 'All', priceBand: [0, 220], query: ''})},
    ...L.INSTRUMENTS.slice(0, 4).map((i) => ({id: `i-${i.code}`, label: `${i.code} ${i.name}`, group: 'Instruments', icon: 'show_chart', run: () => open(i.code)})),
  ];
  return (
    <WithOverlay overlay={
      <CommandPalette open={s.palette} onClose={() => set({palette: false})} commands={commands} placeholder="Type a command or an instrument" emptyText="No command found" />
    }>
    <ScreenScroll>
      <Banner tone="info" title="Demo data">{DEMO_NOTE}</Banner>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" onPress={() => set({palette: true})}>Quick actions</Button>
      </View>
      <Autocomplete label="Search instruments" variant="outlined" value={s.query} onChangeText={(t) => set({query: t})} minChars={1} emptyText="No instrument matches"
        options={L.INSTRUMENTS.map((i) => ({label: `${i.code} ${i.name}`, value: i.code, supporting: i.sector}))} onSelect={(o) => { set({query: ''}); open(o.value); }} />
      <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>Filters</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {['All', ...L.SECTORS].map((x) => <Chip key={x} variant="filter" label={x} selected={s.sector === x} onPress={() => set({sector: x})} />)}
      </View>
      <RangeSlider value={s.priceBand} min={0} max={220} step={5} format={(n) => `$${n}`} labels={['Lowest price', 'Highest price']} onChange={(v) => set({priceBand: v})} />
      <Panel title="Risk and return" summary={`${countLabel(rows.length, 'instrument')}. Across: daily volatility. Up: 90 day return.`}>
        <ScatterChart series={[{label: 'Instruments', points: rows.map((r) => ({x: r.vol, y: r.ret, label: r.code}))}]} height={200} title="Volatility versus 90 day return"
          accessibilityLabel={`Volatility versus return for ${countLabel(rows.length, 'simulated instrument')}`} />
      </Panel>
      <Panel title="Instruments" summary="Sort by a column, press a row to open it.">
        <Grade locale="en-US" title="Instruments" sortKey={s.mKey} sortDir={s.mDir} onSort={(k, d) => set({mKey: k, mDir: d})}
          columns={[{key: 'code', label: 'Code', width: 90}, {key: 'price', label: 'Price', render: 'number', currency: 'USD', decimals: 2}, {key: 'day', label: 'Day', render: 'heat', unit: '%'}, {key: 'ret', label: '90d', render: 'number', unit: '%'}]}
          rows={sorted} emptyText="Nothing matches these filters." onRowPress={(r) => open(String(r.code))} />
      </Panel>

    </ScreenScroll>
    </WithOverlay>
  );
}
