import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {LinearProgress} from './LinearProgress';
import {remainingAnnouncement, elapsedMark, countdownLive, countdownLabels, elapsedClock, validStart, type CountdownLabels} from './timeCopy';

/**
 * Time running out — a slot held while the client finishes booking, an offer, a code's validity.
 *
 * Lifted from the hold countdown a real booking app built by hand, because the hard part is not the
 * clock, it is the ANNOUNCEMENT. A live region that changes every second makes a screen unusable: the
 * reader talks over everything the user is trying to do. So the visible text ticks every second and the
 * announced text changes only at `announceAt` thresholds (default one minute and ten seconds).
 *
 * Below `warnBelow` the colour moves to the error role. `onExpired` fires once.
 *
 * Count-up: pass `since` INSTEAD of `endsAt` to show time elapsed ("2:05") with the same icon, `format`
 * and tick. The live region speaks once per full minute ("2 minutes elapsed"), never every second. There is
 * no `warnBelow` colour, progress bar or `onExpired`, because nothing runs out. Passing both, or neither,
 * warns in development and uses `endsAt`.
 */
export interface CountdownProps {
  /** ISO datetime or epoch ms the countdown ends at. Mutually exclusive with `since`. */
  endsAt?: string | number;
  /** ISO datetime or epoch ms to count UP from. Mutually exclusive with `endsAt`. */
  since?: string | number;
  /** Total length in ms, for the progress bar. Omit to hide the bar. */
  duration?: number;
  /** Visible text. Receives "m:ss". */
  format?: (mmss: string) => string;
  /** Seconds-remaining marks at which the polite live region speaks. */
  announceAt?: number[];
  announce?: (secondsLeft: number) => string;
  warnBelow?: number;
  /** Spoken words. Default `{timeUp: 'Time is up', timeLeft: 'Time left', elapsed: (m) => 'm minutes elapsed'}`. */
  labels?: Partial<CountdownLabels>;
  onExpired?: () => void;
  icon?: string | null;
  /** Clock in epoch ms. Defaults to `Date.now`. Inject a fixed one in tests and stories: with a constant the display does not move. */
  now?: () => number;
  style?: object;
}

const mmss = (ms: number) => { const t = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

export function Countdown({
  endsAt, since, duration, format = (t) => t, announceAt = [60, 10], icon = 'timer', warnBelow = 60,
  announce = remainingAnnouncement, labels,
  onExpired, now: clock = Date.now, style,
}: CountdownProps) {
  const {colors, typescale} = useTheme();
  const L = countdownLabels(labels);
  const countUp = endsAt === undefined && since !== undefined;
  const target = countUp ? since : endsAt;
  const warned = React.useRef(false);
  if (!warned.current && typeof console !== 'undefined') {
    /* Once per mount: this runs on every tick and a warning each second would drown the console. */
    if (endsAt !== undefined && since !== undefined) { warned.current = true; console.warn('Countdown: pass either `endsAt` or `since`, not both. Using `endsAt`.'); }
    else if (endsAt === undefined && since === undefined) { warned.current = true; console.warn('Countdown: pass `endsAt` (count down) or `since` (count up).'); }
    else if (countUp && !validStart(typeof since === 'number' ? since : Date.parse(since as string))) { warned.current = true; console.warn('Countdown: `since` is not a usable start time (an ISO string or epoch ms after 1970). Showing 0:00.'); }
  }
  const end = typeof target === 'number' ? target : target === undefined ? NaN : Date.parse(target);
  const [now, setNow] = React.useState(() => clock());
  const fired = React.useRef(false);
  React.useEffect(() => { const id = setInterval(() => setNow(clock()), 1000); return () => clearInterval(id); }, []);
  const left = end - now;
  const secs = Math.max(0, Math.ceil(left / 1000));
  React.useEffect(() => { if (!countUp && left <= 0 && !fired.current) { fired.current = true; onExpired?.(); } }, [left <= 0]);
  if (countUp) return <CountUp start={end} now={now} format={format} icon={icon} elapsed={L.elapsed} style={style} />;
  const warn = secs <= warnBelow;
  /* The live text is the LAST threshold crossed, so it changes exactly once per mark. */
  const mark = [...announceAt].sort((a, b) => a - b).find((m) => secs <= m);
  const live = countdownLive(secs, mark, announce, labels);
  return (
    <View style={[styles.root, style]}>
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={20} color={warn ? colors.error : colors.onSurfaceVariant} /> : null}
        <Text style={[typescale.bodyMedium, {color: warn ? colors.error : colors.onSurfaceVariant, fontVariant: ['tabular-nums']}]}>
          {format(mmss(left))}
        </Text>
      </View>
      {duration ? <LinearProgress value={Math.max(0, Math.min(1, left / duration))} accessibilityLabel={L.timeLeft} /> : null}
      <Text accessibilityLiveRegion="polite" style={styles.sr}>{live}</Text>
    </View>
  );
}

/* Rendered by `Countdown since`. A separate component so the countdown's hooks run in the same order
   whichever mode is used (the early return above sits after every hook the countdown needs). */
function CountUp({start, now, format, icon, elapsed, style}: {start: number; now: number; format: (t: string) => string; icon: string | null; elapsed: CountdownLabels['elapsed']; style?: object | undefined}) {
  const {colors, typescale} = useTheme();
  const minutes = validStart(start) ? Math.max(0, Math.floor((now - start) / 60000)) : 0;
  const live = minutes > 0 ? elapsed(minutes) : '';
  return (
    <View style={[styles.root, style]}>
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={20} color={colors.onSurfaceVariant} /> : null}
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, fontVariant: ['tabular-nums']}]}>{format(elapsedClock(now, start))}</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.sr}>{live}</Text>
    </View>
  );
}

export interface ElapsedTimerProps {
  /** ISO datetime or epoch ms when it started. */
  since: string | number;
  format?: (minutes: number) => string;
  /** Minutes between announcements. */
  announceEvery?: number;
  /** Spoken words. Default `{elapsed: (m) => 'm minutes elapsed'}`. */
  labels?: Partial<Pick<CountdownLabels, 'elapsed'>>;
  /** Clock in epoch ms. Defaults to `Date.now`. Inject a fixed one in tests and stories. */
  now?: () => number;
  style?: object;
}

/** Time elapsed — a client in the chair. Shows whole minutes, ticks every 30s, announces every N minutes. */
export function ElapsedTimer({since, format = (m) => m + ' min', announceEvery = 5, labels, now: clock = Date.now, style}: ElapsedTimerProps) {
  const {colors, typescale} = useTheme();
  const start = typeof since === 'number' ? since : Date.parse(since);
  const [now, setNow] = React.useState(() => clock());
  React.useEffect(() => { const id = setInterval(() => setNow(clock()), 30000); return () => clearInterval(id); }, []);
  const m = Math.max(0, Math.floor((now - start) / 60000));
  const spoken = elapsedMark(m, announceEvery);
  /* The announcement is spoken once, when the interval mark changes, then cleared. A permanent hidden
     string sits in the reading order next to the visible time and is read twice ("5 min", "5 minutes
     elapsed"). The region exists empty first, so the later text is a change that screen readers speak. */
  const [live, setLive] = React.useState('');
  const lastMark = React.useRef(spoken);
  const {elapsed} = countdownLabels(labels);
  React.useEffect(() => {
    if (lastMark.current === spoken) return;
    lastMark.current = spoken;
    setLive(elapsed(spoken));
    const id = setTimeout(() => setLive(''), 4000);
    return () => clearTimeout(id);
  }, [spoken]);
  /* The visible text has no label of its own, so its accessible name is exactly what is on screen. The
     announcement lives in a separate hidden live region that changes only at the interval. */
  return (
    <View>
      <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant, fontVariant: ['tabular-nums']}, style]}>
        {format(m)}
      </Text>
      <Text accessibilityLiveRegion="polite" style={styles.sr}>{live}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {gap: 6},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  sr: {position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0},
});
