import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {GlassSurface} from '../../../components/futurist/GlassSurface';
import {NeonCard} from '../../../components/futurist/NeonCard';
import {ChamferPanel} from '../../../components/futurist/ChamferPanel';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {VariableHeading} from '../../../components/futurist/VariableHeading';
import {ElasticPress, ElasticRow} from '../../../components/futurist/ElasticPress';
import {GaugeChart} from '../../../components/charts/DonutChart';
import {ActivityRingsChart} from '../../../components/charts/CirclePackChart';
import {LinearWavyProgress, CircularWavyProgress} from '../../../components/expressive/LinearWavyProgress';
import {LoadingIndicator} from '../../../components/expressive/LoadingIndicator';
import {MaterialShape, ShapeMorph} from '../../../components/expressive/MaterialShape';
import {FabMenu} from '../../../components/expressive/FabMenu';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Grid} from '../../_shared';
import {useCtl, useL, useSim} from '../store';
import {kpis, orderCounts} from '../selectors';
import {usd, pct, timeLabel} from '../fmt';

/** The wall-board: the same live numbers as the dashboard, drawn with the futurist components. */
export function ControlRoom() {
  const ctl = useCtl();
  const {colors, typescale} = useTheme();
  const live = useL((s) => s.live);
  const s = useSim((x) => x);
  const k = kpis(s);
  const c = orderCounts(s);
  const [menu, setMenu] = React.useState(false);
  const total = Math.max(1, s.salesOrders.length);
  const invoiced = s.invoices.filter((i) => i.status !== 'draft' && i.status !== 'void').length;
  const fill = pct(c.picking + c.shipped + c.delivered, total);
  const lastRev = s.series.revenue[s.series.revenue.length - 1] ?? 0;
  return (
    <View style={{gap: 16}}>
      <VariableHeading trigger="press" axes={{wght: 800, wdth: 110}}>Operations control room</VariableHeading>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Simulated time ${timeLabel(s.clock)}. ${live ? 'Numbers update every few seconds.' : 'Paused: press Live to resume.'}`}</Text>
      <Grid minItem={220}>
        <GlassSurface prism float layer={2}>
          <View style={{padding: 16, gap: 8}}>
            <DataReadout label="Cash" value={usd(k.cash)} size="md" accent="primary" live={live} trend={{direction: k.cashDelta >= 0 ? 'up' : 'down', label: `${Math.abs(k.cashDelta)}%`}} />
          </View>
        </GlassSurface>
        <GlassSurface layer={1}>
          <View style={{padding: 16}}>
            <DataReadout label="Last 15 minutes" value={usd(lastRev)} size="md" accent="tertiary" live={live} />
          </View>
        </GlassSurface>
        <GlassSurface layer={3}>
          <View style={{padding: 16}}>
            <DataReadout label="Open orders" value={k.openOrders} size="md" accent="secondary" live={live} />
          </View>
        </GlassSurface>
      </Grid>
      <Grid minItem={300}>
        <NeonCard accent="primary">
          <View style={{padding: 16, alignItems: 'center', gap: 8}}>
            <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>Fill rate</Text>
            <GaugeChart value={fill} min={0} max={100} size={180} unit="%" label="Orders in motion" accessibilityLabel={`Fill rate ${fill} percent`} />
          </View>
        </NeonCard>
        <ChamferPanel edge corners="diagonal">
          <View style={{padding: 16, alignItems: 'center', gap: 8}}>
            <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>Pipeline rings</Text>
            <ActivityRingsChart size={180} rings={[{label: 'Picking', value: c.picking, max: Math.max(1, c.new + c.picking)}, {label: 'Shipped', value: c.shipped + c.delivered, max: total}, {label: 'Invoiced', value: invoiced, max: Math.max(1, s.invoices.length)}]} accessibilityLabel="Order pipeline rings" />
          </View>
        </ChamferPanel>
        <NeonCard accent="tertiary" alt>
          <View style={{padding: 16, gap: 12}}>
            <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>Warehouse load</Text>
            <LinearWavyProgress value={Math.min(1, (c.new + c.picking) / 12)} width={220} />
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
              <CircularWavyProgress value={Math.min(1, s.salesOrders.filter((o) => o.status === 'shipped').length / 8)} size={64} />
              {live ? <LoadingIndicator size={40} contained /> : <Icon name="pause_circle" size={40} color={colors.onSurfaceVariant} />}
              <MaterialShape name="cookie" size={40} color={colors.primary} />
              <ShapeMorph from="circle" to="square" trigger="press" size={40} color={colors.tertiary} />
            </View>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Press the shape to morph it.</Text>
          </View>
        </NeonCard>
      </Grid>
      <ElasticRow>
        <ElasticPress><Button variant="filled" size="m" icon={<Icon name="bolt" />} onPress={() => ctl.advance(24)}>Simulate burst</Button></ElasticPress>
        <ElasticPress><Button variant="tonal" size="m" icon={<Icon name="restart_alt" />} onPress={() => ctl.set({overlay: 'reset'})}>Reset demo data</Button></ElasticPress>
      </ElasticRow>
      <View style={{alignItems: 'flex-end', minHeight: 72}}>
        <FabMenu open={menu} onToggle={() => setMenu(!menu)} icon={<Icon name="add" />} closeIcon={<Icon name="close" />}
          items={[
            {key: 'cust', label: 'New customer', icon: <Icon name="person_add" />, onPress: () => { setMenu(false); ctl.nav.current?.push({screen: 'customer-new', title: 'New customer'}); }},
            {key: 'je', label: 'Journal entry', icon: <Icon name="edit_note" />, onPress: () => { setMenu(false); ctl.nav.current?.push({screen: 'journal-new', title: 'New journal entry'}); }},
            {key: 'po', label: 'Purchase order', icon: <Icon name="shopping_bag" />, onPress: () => { setMenu(false); ctl.nav.current?.select('ops'); }},
          ]} />
      </View>
    </View>
  );
}
