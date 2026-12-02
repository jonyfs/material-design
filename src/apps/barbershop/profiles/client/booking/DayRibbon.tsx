import React from 'react';
import {View, Text, Animated, PanResponder, Pressable, useReducedMotion} from '../../../../../rn';
import {StateLayer} from '../../../../../components/StateLayer';
import type {PressState} from '../../../../../components/pressState';
import {useTheme} from '../../../../../theme/ThemeContext';
import {MaterialShape} from '../../../../../components/expressive/MaterialShape';
import {Deco} from '../../../../_shared';
import {DecoFill} from '../../../features/ui/ui';
import {ui} from '../../../features/engine/engine';
import type {Ribbon} from '../../../features/engine/ui-core';
import {minutesLabel} from '../../../features/ui/fmt';
import {useIdentity} from '../../../tenants/theme';

/**
 * The Day Ribbon: the whole open day as one horizontal band. Booked time is dim, free time is a tonal band, and a "chair"
 * pill as long as the service can be dragged along it. On release it springs to the nearest valid start of the slot step.
 * It is also a slider for the keyboard (arrow keys, Home, End). The time list under it is the accessible equivalent.
 */
export function DayRibbon({ribbon, durationMin, selected, onSelect, label}: {ribbon: Ribbon; durationMin: number; selected: number | null; onSelect: (startMin: number) => void; label: string}) {
  const {colors, typescale, shape} = useTheme();
  const id = useIdentity();
  const reduced = useReducedMotion();
  const [w, setW] = React.useState(0);
  const first = ribbon.work.length ? Math.floor(Math.min(...ribbon.work.map((i) => i.startMin)) / 60) * 60 : 540;
  const last = ribbon.work.length ? Math.ceil(Math.max(...ribbon.work.map((i) => i.endMin)) / 60) * 60 : 1080;
  const scale = w > 0 ? w / (last - first) : 0;
  const pillW = Math.max(128, durationMin * scale);
  const x = React.useRef(new Animated.Value(0)).current;
  const live = React.useRef({selected, scale, first, ribbon, durationMin, onSelect});
  live.current = {selected, scale, first, ribbon, durationMin, onSelect};
  const dragFrom = React.useRef(0);
  const [drag, setDrag] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (selected === null || !scale) return;
    const to = (selected - first) * scale;
    if (reduced) x.setValue(to);
    else Animated.spring(x, {toValue: to, stiffness: id.motion.stiffness, damping: id.motion.damping, mass: id.motion.mass, useNativeDriver: false}).start();
  }, [selected, scale, first, reduced, x, id.motion]);

  const snap = (minute: number) => ui.snapStart(live.current.ribbon.free, live.current.durationMin, live.current.ribbon.step, minute);
  const starts = React.useMemo(() => {
    const out: number[] = [];
    for (const iv of ribbon.free) for (let s = Math.ceil(iv.startMin / ribbon.step) * ribbon.step; s + durationMin <= iv.endMin; s += ribbon.step) out.push(s);
    return out;
  }, [ribbon, durationMin]);

  const pan = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { dragFrom.current = live.current.selected ?? live.current.ribbon.free[0]?.startMin ?? 0; },
    onPanResponderMove: (_e, g) => { if (live.current.scale) setDrag(dragFrom.current + g.dx / live.current.scale); },
    onPanResponderRelease: (_e, g) => {
      setDrag(null);
      if (!live.current.scale) return;
      const to = snap(dragFrom.current + g.dx / live.current.scale);
      if (to !== null) live.current.onSelect(to);
    },
    onPanResponderTerminate: () => setDrag(null),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  const key = (e: {key?: string; preventDefault?: () => void}) => {
    if (!starts.length) return;
    const cur = selected ?? starts[0];
    const i = starts.findIndex((s) => s >= cur);
    let to: number | undefined;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') to = starts[Math.min(starts.length - 1, (starts[i] === cur ? i : i - 1) + 1)];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') to = starts[Math.max(0, (i === -1 ? starts.length : i) - 1)];
    else if (e.key === 'Home') to = starts[0];
    else if (e.key === 'End') to = starts[starts.length - 1];
    if (to !== undefined) { e.preventDefault?.(); onSelect(to); }
  };

  const hours: number[] = [];
  for (let m = first; m <= last; m += 60) hours.push(m);
  const stepH = scale * 60 >= 44 ? 1 : 2;
  const shown = drag !== null ? drag : selected;
  const dir = ribbon.work.length ? '' : 'No open time this day.';
  return (
    <View style={{gap: 8}}>
      <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{height: 64, borderRadius: shape.large, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden'}}>
        <DecoFill>
          {ribbon.work.map((iv, i) => <View key={`w${i}`} style={{position: 'absolute', start: (iv.startMin - first) * scale, width: (iv.endMin - iv.startMin) * scale, top: 0, bottom: 0, backgroundColor: colors.primaryContainer}} />)}
          {ribbon.busy.map((iv, i) => <View key={`b${i}`} style={{position: 'absolute', start: (iv.startMin - first) * scale, width: Math.max(2, (iv.endMin - iv.startMin) * scale), top: 8, bottom: 8, borderRadius: shape.small, backgroundColor: colors.onSurfaceVariant, opacity: 0.45}} />)}
        </DecoFill>
        {w > 0 && selected !== null ? (
          <Animated.View style={{position: 'absolute', top: 8, start: drag !== null ? (drag - first) * scale : x, width: pillW, height: 48}} {...pan.panHandlers}>
            <Pressable accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{min: starts[0] ?? 0, max: starts[starts.length - 1] ?? 0, now: selected, text: minutesLabel(selected)}}
              role="slider" aria-valuemin={starts[0] ?? 0} aria-valuemax={starts[starts.length - 1] ?? 0} aria-valuenow={selected} aria-valuetext={minutesLabel(selected)} {...{'aria-orientation': 'horizontal', onKeyDown: key}}
              style={{flex: 1, borderRadius: shape.full, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10}}>
              {({pressed, hovered, focused}: PressState) => (<>
                <StateLayer color={colors.onPrimary} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
                <Deco><MaterialShape name={id.shapes[0]} size={26} color={colors.onPrimary} /></Deco>
                <Text numberOfLines={1} style={[typescale.labelLarge, {color: colors.onPrimary, flexShrink: 1}]}>{minutesLabel(shown ?? selected)}</Text>
              </>)}
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
      <View style={{height: 18}}>
        <Deco>{hours.filter((_, i) => i % stepH === 0).map((m) => <Text key={m} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, position: 'absolute', start: Math.min(w - 36, Math.max(0, (m - first) * scale - 12))}]}>{minutesLabel(m).replace(':00', '')}</Text>)}</Deco>
      </View>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{dir || 'Drag the chair along the day, or use the arrow keys. Grey blocks are booked.'}</Text>
    </View>
  );
}
