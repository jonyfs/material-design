import React from 'react';
import {View, Text, TextInput, PanResponder, StyleSheet} from '../../rn';
import {Svg, Path} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';

/**
 * Capture a handwritten signature — a service consent, a delivery, a waiver.
 *
 * Built on the SVG seam the charts already use, so it needs no extra native dependency: strokes are
 * collected through PanResponder and rendered as paths. `onChange` hands back the strokes as one SVG path
 * string, which stores in a text column, re-renders at any size and can be rasterised server-side. A PNG
 * would need a native view-shot module and loses the vector.
 *
 * Points are smoothed with quadratic midpoints, which is the difference between a signature and a
 * polyline. The baseline and the "Sign here" hint are drawn underneath, because an empty white box gives
 * no clue where the pen should go or how big to write.
 *
 * A signature cannot be drawn by everyone. Pair it with a typed-name fallback (`allowTyped`) — the
 * accessible alternative — rather than making the canvas the only way through the form.
 */
export interface SignaturePadProps {
  onChange?: (svgPath: string) => void;
  height?: number;
  strokeWidth?: number;
  label?: string;
  /** Show a "Type instead" path for people who cannot draw. */
  allowTyped?: boolean;
  /** Wording, so the pad can be translated. Defaults are English. */
  labels?: {hint?: string; typeInstead?: string; drawInstead?: string; typedLabel?: string; clear?: string; empty?: string; signed?: string};
  /** Called when the person switches to typing. The pad also swaps to a built-in name field, so the alternative works with no wiring. */
  onTypeInstead?: () => void;
  /** The typed name, as it changes. Empty string when cleared. */
  onTypedChange?: (name: string) => void;
  style?: object;
}

type Point = [number, number];
type Stroke = Point[];

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
function toPath(strokes: Stroke[]) {
  return strokes.map((s) => {
    const first = s[0];
    if (!first) return ''; // an empty stroke used to throw; strokes always start with a point
    if (s.length === 1) return `M${first[0]} ${first[1]}l0.1 0`;
    let d = `M${first[0].toFixed(1)} ${first[1].toFixed(1)}`;
    for (let i = 1; i < s.length - 1; i++) {
      const p = s[i], q = s[i + 1];
      if (!p || !q) continue; // unreachable: i + 1 < s.length
      const m = mid(p, q);
      d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
    }
    const l = s[s.length - 1] ?? first;
    return d + `L${l[0].toFixed(1)} ${l[1].toFixed(1)}`;
  }).join('');
}

export function SignaturePad({onChange, height = 180, strokeWidth = 2.5, label = 'Signature', allowTyped = true, onTypeInstead, onTypedChange, labels, style}: SignaturePadProps) {
  const {colors, typescale, shape} = useTheme();
  const [strokes, setStrokesState] = React.useState<Stroke[]>([]);
  /* The latest strokes, mirrored in a ref so the release handler reports them without calling the parent from
     inside a state updater (React may run an updater twice, so onChange fired twice under StrictMode, #234). */
  const latest = React.useRef<Stroke[]>([]);
  const setStrokes = (next: Stroke[]) => { latest.current = next; setStrokesState(next); };
  const cur = React.useRef<Stroke | null>(null);
  const cb = React.useRef(onChange);
  cb.current = onChange;
  const pan = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const {locationX: x, locationY: y} = e.nativeEvent;
      const stroke: Stroke = [[x, y]];
      cur.current = stroke;
      setStrokes([...latest.current, stroke]);
    },
    onPanResponderMove: (e) => {
      const {locationX: x, locationY: y} = e.nativeEvent;
      const stroke = cur.current;
      if (!stroke) return;
      stroke.push([x, y]);
      setStrokes([...latest.current.slice(0, -1), [...stroke]]);
    },
    onPanResponderRelease: () => {
      cur.current = null;
      cb.current?.(toPath(latest.current));
    },
  }), []);
  const [typed, setTyped] = React.useState(false);
  const [name, setName] = React.useState('');
  const clear = () => { setStrokes([]); onChange?.(''); };
  const empty = !strokes.length;
  /* One value at a time: typing drops the drawn path, drawing drops the typed name, and both are reported
     as cleared, so a form never holds a stale typed name beside a drawn path (or the reverse). */
  const switchMode = () => {
    if (typed) {
      if (name) { setName(''); onTypedChange?.(''); }
    } else {
      if (strokes.length) clear();
      onTypeInstead?.();
    }
    setTyped(!typed);
  };
  const L = {hint: 'Sign here', typeInstead: 'Type instead', drawInstead: 'Draw instead', typedLabel: 'Type your full name', clear: 'Clear', empty: 'empty. Draw with a finger or stylus', signed: 'signed', ...labels};
  return (
    <View style={style}>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant, marginBottom: 6}]}>{label}</Text>
      {typed ? (
        <TextInput
          value={name}
          onChangeText={(t: string) => { setName(t); onTypedChange?.(t); }}
          accessibilityLabel={L.typedLabel}
          placeholder={L.typedLabel}
          placeholderTextColor={colors.onSurfaceVariant}
          autoComplete="name"
          style={[typescale.headlineSmall, styles.typed, {height, borderRadius: shape.medium, borderColor: colors.outline, backgroundColor: colors.surfaceContainerLowest, color: colors.onSurface}]}
        />
      ) : (
      <View
        {...pan.panHandlers}
        accessibilityRole="image"
        accessibilityLabel={label + ', ' + (empty ? L.empty : L.signed)}
        style={[styles.pad, {height, borderRadius: shape.medium, borderColor: colors.outline, backgroundColor: colors.surfaceContainerLowest}]}>
        <View pointerEvents="none" style={[styles.base, {borderTopColor: colors.outlineVariant}]} />
        {empty ? (
          <Text pointerEvents="none" style={[typescale.bodyMedium, styles.hint, {color: colors.onSurfaceVariant}]}>{L.hint}</Text>
        ) : null}
        <Svg width="100%" height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={toPath(strokes)} stroke={colors.onSurface} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
      )}
      <View style={styles.actions}>
        {allowTyped ? (
          <Button variant="text" onPress={switchMode}>
            {typed ? L.drawInstead : L.typeInstead}
          </Button>
        ) : <View />}
        {typed
          ? <Button variant="text" disabled={!name} onPress={() => { setName(''); onTypedChange?.(''); }}>{L.clear}</Button>
          : <Button variant="text" disabled={empty} onPress={clear}>{L.clear}</Button>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  typed: {borderWidth: 1, paddingHorizontal: 24},
  pad: {borderWidth: 1, overflow: 'hidden', position: 'relative'},
  base: {position: 'absolute', start: 24, end: 24, bottom: 36, borderTopWidth: 1},
  hint: {position: 'absolute', start: 24, bottom: 12},
  actions: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 4},
});
