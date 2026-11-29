import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {CandlestickChart} from '../../../components/charts/CandlestickChart';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {Grid, ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {Panel} from '../../energy/ui';
import {L, CANDLE_DAYS, pct, usd, type S} from '../data';

export function Instrument({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const code = String(route.params?.code ?? 'CW-01');
  const i = L.find(code);
  const candles = L.candles(code, CANDLE_DAYS[s.candleSpan]);
  const hi = Math.max(...candles.map((c) => c.h)), lo = Math.min(...candles.map((c) => c.l));
  const watched = s.watch.includes(code);
  const ch = L.change(code);
  return (
    <ScreenScroll maxWidth={640}>
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{`${code} ${i.name}`}</Text>
      <Chip variant="suggestion" label={`See ${i.sector} instruments`} icon="filter_alt" onPress={() => { set({sector: i.sector}); nav.select('markets'); }} />
      <Grid minItem={120}>
        <DataReadout label="Price" value={usd(L.price(code))} size="sm" trend={{direction: ch >= 0 ? 'up' : 'down', label: pct(ch)}} />
        <DataReadout label="High" value={usd(hi)} size="sm" accent="secondary" />
        <DataReadout label="Low" value={usd(lo)} size="sm" accent="tertiary" />
      </Grid>
      <Panel title="Daily candles" summary={`${s.candleSpan}: low ${usd(lo)}, high ${usd(hi)}. Simulated data.`}
        action={<View style={{flexDirection: 'row', gap: 4}}>{(['2W', '1M', '3M'] as const).map((k) => <ToggleButton key={k} size="xs" variant="tonal" selected={s.candleSpan === k} onChange={() => set({candleSpan: k})}>{k}</ToggleButton>)}</View>}>
        <CandlestickChart candles={candles} height={220} title={`${code} daily candles`} accessibilityLabel={`${code} simulated daily candles over ${s.candleSpan}, low ${usd(lo)}, high ${usd(hi)}`} />
      </Panel>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="filled" size="m" onPress={() => { set({trade: {...s.trade, code}}); nav.select('trade'); }}>Simulate a trade</Button>
        <Button variant="tonal" size="m" onPress={() => set({watch: watched ? s.watch.filter((c) => c !== code) : [...s.watch, code]})}>{watched ? 'Remove from watchlist' : 'Add to watchlist'}</Button>
      </View>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Demo data, not financial advice.</Text>
    </ScreenScroll>
  );
}
