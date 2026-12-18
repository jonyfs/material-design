import React from 'react';
import {Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {BarChart} from '../../../components/charts/BarChart';
import {HexbinChart} from '../../../components/charts/HexbinChart';
import {TimelineChart} from '../../../components/charts/TimelineChart';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {Grid, ScreenScroll, useAppState, fixtures as f} from '../../_shared';
import {Panel} from '../../_shared';
import {L, dayLabels, deliveriesPerDay, effStatus, type S} from '../data';

export function Analytics() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const n = s.range === 'week' ? 7 : 14;
  const days = deliveriesPerDay(n);
  const total = days.reduce((a, d) => a + d.onTime + d.late, 0);
  const late = days.reduce((a, d) => a + d.late, 0);
  const counts = L.statusCounts(L.SHIPMENTS.map((x) => ({...x, status: effStatus(x, s.delivered)})) as never) as Record<string, number>;
  const pts = L.SHIPMENTS.flatMap((x, i) => { const r = f.rng(`pt:${i}`); return Array.from({length: 6}, () => { const p = L.positionAlong(x.route.path, r()); return {x: p.x + (r() - 0.5) * 6, y: p.y + (r() - 0.5) * 6}; }); });
  return (
    <ScreenScroll maxWidth={900}>
      <SegmentedButton accessibilityLabel="Time range" segments={[{key: 'week', label: '7 days'}, {key: 'fortnight', label: '14 days'}]} selected={[s.range]} onChange={(k) => k[0] && set({range: k[0] as S['range']})} />
      <Grid minItem={140}>
        <DataReadout label="Deliveries" value={total} size="sm" />
        <DataReadout label="On time" value={Math.round(((total - late) / total) * 100)} unit="%" size="sm" accent="secondary" />
        <DataReadout label="In transit now" value={counts['In transit'] + counts['Out for delivery']} size="sm" accent="tertiary" />
      </Grid>
      <Panel title="Deliveries per day" summary={`${total} deliveries, ${late} late over ${n} days.`}>
        <BarChart stacked series={[{label: 'On time', data: days.map((d) => d.onTime)}, {label: 'Late', data: days.map((d) => d.late)}]} labels={dayLabels(n)} height={210} title="Deliveries per day, on time and late"
          accessibilityLabel={`Deliveries per day over ${n} days: ${total} in total, ${late} late`} />
      </Panel>
      <Panel title="Where vans stop" summary="Denser hexagons are busier areas of the network.">
        <HexbinChart points={pts} height={210} radius={13} title="Density of stops across the network" accessibilityLabel="Hexagon map of stop density across the network" />
      </Panel>
      <Panel title="Network events" summary="Milestones over the last week.">
        <TimelineChart events={[{label: 'Storm warning', at: 1, kind: 'note'}, {label: 'Harbor Point reopened', at: 3, kind: 'milestone'}, {label: 'New van added', at: 5, kind: 'milestone'}, {label: 'Peak volume', at: 6.4, kind: 'note'}]} min={0} max={7} ticks={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, at) => ({label, at}))}
          height={120} title="Network events this week" accessibilityLabel="Four network events this week: storm warning, harbor reopened, new van, peak volume" />
      </Panel>
    </ScreenScroll>
  );
}
