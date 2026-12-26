import React from 'react';
import {View, Text, StyleSheet, useWindowDimensions} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {useClockValue} from '../useClockValue';
import {describeDay, pickTicks, placeNow, placeSpans, tapeColors, timeFormatter, toMs, type DayTapeLabels, type DayTapeSpan, type DayTapeState, type DayTapeTone, type Instant} from './dayTapeCore';

/**
 * One working day drawn to scale: what is done, what is under way or next, the breaks, the free gaps, and a line for now.
 *
 * The point is the size of the gaps. "2 of 8 done" does not say that the afternoon has a hole of an hour; the tape shows
 * the hole one hour wide. It is a glance, not a control: nothing on it can be pressed, so a short span may be narrower
 * than a touch target. For instants with labels use `TimelineChart`, for tasks on their own rows `GanttChart`, and to
 * choose or move events `Calendar`.
 *
 * Each state has its own SHAPE, so the tape reads in greyscale: `done` is a low solid bar, `current` a solid bar over the
 * full height, `next` a solid bar a little lower, `booked` a tinted box with an outline, `break` an empty dashed box,
 * and `free` a thin line. Time the spans do not cover stays blank.
 *
 * Screen readers get one image with one sentence (`accessibilityLabel`, or a summary made from `labels`), never the
 * parts. It is not a live region: the now line moves in silence.
 *
 * Times are drawn in `timeZone`, the place's zone and not the device's. Both `timeZone` and `locale` are required: a
 * default would differ between a server and a browser. The now line needs a clock, so it is not in server markup.
 */
export interface DayTapeProps {
  /** When the day opens: an ISO datetime with its offset or `Z`, or epoch milliseconds. */
  start: Instant;
  end: Instant;
  /** In any order. A span is cut at the edges of the day. */
  spans: DayTapeSpan[];
  /** IANA zone of the place, e.g. "Europe/Paris". */
  timeZone: string;
  /** BCP 47 locale for the hours, e.g. "en-GB". */
  locale: string;
  /** `inverse` for a tape on an `inverseSurface`. */
  tone?: DayTapeTone;
  /** The line for the current time. It is drawn only while the day is open. Default true. */
  showNow?: boolean;
  /** Clock in epoch ms. Defaults to `Date.now`. Inject a fixed one in tests and stories. */
  now?: () => number;
  /** Writes an hour of the scale and a time of the summary. `where` says which. Default: `Intl` in `locale` and `timeZone`. */
  formatTime?: (ms: number, where: 'scale' | 'summary') => string;
  /** The words of the summary, each a function of its times or count. A function that returns '' drops its part. */
  labels?: Partial<DayTapeLabels>;
  /** Replaces the whole summary. */
  accessibilityLabel?: string;
  style?: object;
}

const TRACK = 32;
const HEIGHT: Record<DayTapeState, number> = {done: 10, current: TRACK, next: 24, booked: 24, break: 24, free: 2};
/** The width a label of the scale gets, at the default text size: enough for "10:30 AM" in the locales checked. */
const LABEL = 64;
/** Before the first layout, and so on a server, the scale is the one of a narrow phone. */
const NARROW = 240;
const pct = (n: number) => `${+(n * 100).toFixed(3)}%` as const;

export function DayTape({start, end, spans = [], timeZone, locale, tone = 'surface', showNow = true, now: clock = Date.now, formatTime, labels, accessibilityLabel, style}: DayTapeProps) {
  const {colors, shape, typescale} = useTheme();
  const [width, setWidth] = React.useState(NARROW);
  /* The system's text size, which grows the hours. Always 1 on the web, where the browser zooms the page. */
  const scale = useWindowDimensions().fontScale || 1;
  const minute = useClockValue(() => (showNow ? Math.floor(clock() / 60_000) : null));
  const intl = React.useMemo(() => timeFormatter(locale, timeZone), [locale, timeZone]);

  const placed = placeSpans(spans, start, end);
  if (!placed) return null;
  const now = minute !== null ? minute * 60_000 : null;
  const at = placeNow(now, start, end);
  const from = toMs(start), length = toMs(end) - from;
  const {ink, accent, mark, gap} = tapeColors(colors, tone);
  const onScale = (ms: number) => (formatTime ? formatTime(ms, 'scale') : intl(ms));
  const inWords = (ms: number) => (formatTime ? formatTime(ms, 'summary') : intl(ms, true));
  const label = LABEL * scale;
  const ticks = pickTicks(start, end, timeZone, width, label);

  const look: Record<DayTapeState, object> = {
    done: {backgroundColor: ink},
    current: {backgroundColor: accent},
    next: {backgroundColor: accent},
    booked: {borderWidth: 1, borderColor: ink},
    break: {borderWidth: 1, borderStyle: 'dashed', borderColor: ink},
    free: {backgroundColor: ink},
  };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel ?? describeDay(placed, start, end, now, inWords, labels)}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.root, style]}>
      <View style={styles.track}>
        {placed.map((p, i) => (
          <View key={i} testID={`tape-${p.state}`} style={[styles.slot, {start: pct(p.at), width: pct(p.size)}]}>
            <View style={[styles.span, {height: HEIGHT[p.state], borderRadius: Math.min(shape.extraSmall, HEIGHT[p.state] / 2)}, look[p.state]]}>
              {p.state === 'booked' ? <View style={[StyleSheet.absoluteFill, {backgroundColor: ink, opacity: 0.24}]} /> : null}
            </View>
          </View>
        ))}
        {at !== null ? (
          <View testID="tape-now" style={[styles.now, {start: pct(at), backgroundColor: mark, borderColor: gap}]} />
        ) : null}
      </View>
      <View style={{minHeight: Number(typescale.labelSmall.lineHeight) * scale}}>
        {ticks.map((ms, i) => {
          const first = i === 0, last = i > 0 && i === ticks.length - 1;
          return (
            /* The two ends sit inside the tape's edges, on their own side in either reading direction. */
            <Text key={ms} style={[typescale.labelSmall, styles.tick, {color: ink},
              first ? {start: 0} : last ? {end: 0} : {start: pct((ms - from) / length), width: label, marginStart: -label / 2}]}>
              {onScale(ms)}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch', gap: 4},
  track: {height: TRACK + 8, justifyContent: 'center'},
  slot: {position: 'absolute', top: 4, height: TRACK, justifyContent: 'center'},
  /* 1dp on each side keeps two neighbours apart; the floor keeps a very short one visible. */
  span: {marginHorizontal: 1, minWidth: 3, overflow: 'hidden'},
  /* 2dp of line and 1dp of the surface on each side, centred on the minute. It stands out of the track at both ends. */
  now: {position: 'absolute', top: 0, bottom: 0, width: 4, marginStart: -2, borderStartWidth: 1, borderEndWidth: 1},
  tick: {position: 'absolute', top: 0, textAlign: 'center', fontVariant: ['tabular-nums']},
});
