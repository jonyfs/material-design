import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {Svg, Line, Circle, Rect, G} from '../../../svg';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Chip} from '../../../components/collections/Chip';
import {Tooltip} from '../../../components/collections/Tooltip';
import {Timeline} from '../../../components/collections/Timeline';
import {Select} from '../../../components/forms/Select';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {ScreenScroll, useAppState} from '../../_shared';
import {Panel, WithOverlay, Grid} from '../../energy/ui';
import {L, VEHICLES, hubName, mins, type S} from '../data';

/** Token-coloured schematic of the hub network: no map tiles. Hubs are 48dp buttons laid over the drawing. */
function Schematic({s, set, path}: {s: S; set: (p: Partial<S>) => void; path: string[]}) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const h = Math.min(380, Math.round(w * 0.62));
  const px = (x: number) => (x / 100) * w, py = (y: number) => (y / 100) * h;
  const onPath = (a: string, b: string) => { const i = path.indexOf(a); return i >= 0 && path[i + 1] === b || (path.indexOf(b) >= 0 && path[path.indexOf(b) + 1] === a); };
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{width: '100%', height: h || 200, borderRadius: 16, backgroundColor: colors.surfaceContainerLow, overflow: 'hidden'}}>
      {w > 0 ? (
        <>
          <Svg width={w} height={h} accessibilityLabel={`Network schematic. Route: ${path.map(hubName).join(', then ')}`}>
            <Rect width={w} height={h} fill={colors.surfaceContainerLow} />
            {L.EDGES.map(([a, b]: [string, string, number]) => (
              <Line key={a + b} x1={px(L.hub(a).x)} y1={py(L.hub(a).y)} x2={px(L.hub(b).x)} y2={py(L.hub(b).y)} stroke={onPath(a, b) ? colors.primary : colors.outline} strokeWidth={onPath(a, b) ? 5 : 2} strokeDasharray={onPath(a, b) ? undefined : '6 5'} />
            ))}
            {L.HUBS.map((hb) => (
              <G key={hb.id}>
                <Circle cx={px(hb.x)} cy={py(hb.y)} r={s.closed.includes(hb.id) ? 10 : 12} fill={s.closed.includes(hb.id) ? colors.errorContainer : path.includes(hb.id) ? colors.primary : colors.surface} stroke={s.closed.includes(hb.id) ? colors.error : colors.primary} strokeWidth={3} />
              </G>
            ))}
            {VEHICLES.filter((v) => (s.vehicles[v.id] ?? v.status) === 'Moving').map((v) => {
              const p = L.positionAlong([v.at, L.HUBS[(L.HUBS.findIndex((x) => x.id === v.at) + 1) % L.HUBS.length].id], 0.4);
              return <Rect key={v.id} x={px(p.x) - 5} y={py(p.y) - 5} width={10} height={10} rx={2} fill={colors.tertiary} />;
            })}
          </Svg>
          {L.HUBS.map((hb) => (
            <Text key={`l-${hb.id}`} {...({'aria-hidden': true} as object)} style={[typescale.labelSmall, {position: 'absolute', left: px(hb.x) - 40, width: 80, top: py(hb.y) + 14, textAlign: 'center', color: colors.onSurface}]}>{hb.name.split(' ')[0]}</Text>
          ))}
          {L.HUBS.map((hb) => (
            <Pressable key={hb.id} accessibilityRole="button" accessibilityLabel={`${hb.name}${s.closed.includes(hb.id) ? ', closed' : ''}`} accessibilityState={{selected: s.tip === hb.id}}
              onPress={() => set({tip: s.tip === hb.id ? null : hb.id})} style={{position: 'absolute', left: px(hb.x) - 24, top: py(hb.y) - 24, width: 48, height: 48}} />
          ))}
          {s.tip ? (
            <View style={{position: 'absolute', left: Math.max(4, Math.min(w - 190, px(L.hub(s.tip).x) - 90)), top: Math.min(h - 70, py(L.hub(s.tip).y) + 24)}}>
              <Tooltip open variant="rich" subhead={hubName(s.tip)} placement="top" onDismiss={() => set({tip: null})}
                actions={[{label: 'Route here', onPress: () => set({to: s.tip!, tip: null})}, {label: s.closed.includes(s.tip) ? 'Reopen' : 'Close hub', onPress: () => set({closed: s.closed.includes(s.tip!) ? s.closed.filter((c) => c !== s.tip) : [...s.closed, s.tip!], tip: null})}]}>
                {`${L.SHIPMENTS.filter((x) => x.from === s.tip || x.to === s.tip).length} shipments touch this hub.`}
              </Tooltip>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

export function MapRoute() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const route = L.shortestPath(s.from, s.to, s.closed);
  const open = L.shortestPath(s.from, s.to);
  const options = L.HUBS.map((h) => ({label: h.name, value: h.id}));
  const speed = 55;
  const extra = route && open ? route.km - open.km : 0;
  return (
    <WithOverlay overlay={
      <SideSheet open={s.sheet} variant="modal" width={320} headline="Route options" onDismiss={() => set({sheet: false})}
        actions={<><Button variant="text" size="m" onPress={() => set({closed: []})}>Reopen all</Button><Button variant="filled" size="m" onPress={() => set({sheet: false})}>Done</Button></>}>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Close a hub to plan around it.</Text>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 12}}>
          {L.HUBS.map((h) => <Chip key={h.id} variant="filter" label={h.name} selected={s.closed.includes(h.id)} onPress={() => set({closed: s.closed.includes(h.id) ? s.closed.filter((c) => c !== h.id) : [...s.closed, h.id]})} />)}
        </View>
      </SideSheet>
    }>
      <ScreenScroll maxWidth={900}>
        <Grid minItem={200}>
          <Select label="From" value={s.from} options={options} onChange={(v) => set({from: v})} />
          <Select label="To" value={s.to} options={options} onChange={(v) => set({to: v})} />
        </Grid>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Button variant="tonal" size="m" onPress={() => set({sheet: true})}>{`Route options${s.closed.length ? `, ${s.closed.length} closed` : ''}`}</Button>
          <Button variant="text" size="m" onPress={() => set({from: s.to, to: s.from})}>Swap</Button>
        </View>
        {!route ? <Banner tone="error" title="No route">{s.from === s.to ? 'Pick two different hubs.' : 'Every path is closed. Reopen a hub in Route options.'}</Banner> : extra > 0 ? <Banner tone="warning" title="Detour">{`Closed hubs add ${extra} km.`}</Banner> : null}
        <Schematic s={s} set={set} path={route?.path ?? []} />
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Schematic, not to scale. Press a hub for details. Squares are moving vans.</Text>
        {route ? (
          <Panel title="Route" summary={`${route.path.map(hubName).join(' to ')}`}>
            <Grid minItem={120}>
              <DataReadout label="Distance" value={route.km} unit="km" size="sm" />
              <DataReadout label="Drive time" value={mins(L.etaMinutes(route.km, speed, 0))} size="sm" accent="secondary" />
            </Grid>
            <Timeline events={route.path.map((id, i) => ({key: id, title: hubName(id), time: i === 0 ? 'Start' : i === route.path.length - 1 ? 'End' : `Stop ${i}`, status: 'upcoming' as const}))} />
          </Panel>
        ) : null}
      </ScreenScroll>
    </WithOverlay>
  );
}
