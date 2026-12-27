import React from 'react';
import {Animated, View, Text, Pressable, StyleSheet} from '../../rn';
import {webProps} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {Icon} from '../core/Icon';
import {ScreenReaderOnly} from '../core/SpokenText';
import {StateLayer} from '../StateLayer';
import {useClockValue} from '../useClockValue';
import {useOverlayMotion} from '../useOverlayMotion';
import type {PressState} from '../pressState';
import {minutesSince, nowBarName} from './nowBarCopy';

/**
 * What is in progress, on every screen: a thin bar above the bottom navigation with one action, so leaving the screen
 * where a job was started does not lose it. A visit under way, a timer, a call, a recording.
 *
 * It takes its place in the layout, at the foot of the content column and above the navigation bar, and nothing when it is
 * closed. It never floats: a bar that lies over a list hides its last row for good. With a navigation rail or a drawer it
 * goes at the foot of the content column, not across the window. Keep a `Snackbar` inside the content, so that it opens
 * above the bar. Leave the bar out of the screen that already shows the same job.
 *
 * The bar and its action are two controls, side by side: the text opens the job (`onPress`), the button acts on it. The
 * action is tonal, never filled, because the screen behind has its own main button.
 *
 * `since` counts whole minutes on the device, in silence: this is not a live region, and a reader hears the time when it
 * reaches the bar. Say anything else, such as "in 1 h 55", with `detail`.
 *
 * Keep it mounted and toggle `open`: it then slides in and out (under reduced motion it only fades), and it keeps what it
 * last showed on its way out.
 */
export interface NowBarProps {
  open?: boolean;
  /** What state this is: "Now", "Today 10:30". Also names the region for a screen reader, unless `regionLabel` does. */
  label: string;
  /** Who or what it is about. */
  title: string;
  /** Any short text after the title. Takes the place of the elapsed time. */
  detail?: string;
  /** When it started, an ISO datetime or epoch ms: shows the minutes since then. */
  since?: string | number;
  /** Writes the elapsed minutes. Default: "16 min". */
  formatElapsed?: (minutes: number) => string;
  /** Symbol name, before the label. */
  icon?: string;
  /** Opens the job. Without it the text is only text. */
  onPress?: () => void;
  action?: {label: string; onPress: () => void; icon?: string; /** Has to contain the label. */ accessibilityLabel?: string};
  /** Replaces the spoken name of the text, which is its parts in order. It has to contain what is drawn. */
  accessibilityLabel?: string;
  regionLabel?: string;
  /** Space for the system's home indicator, when no navigation bar is under it. */
  bottomInset?: number;
  /** Clock in epoch ms. Defaults to `Date.now`. Inject a fixed one in tests and stories. */
  now?: () => number;
  style?: object;
}

const minutesText = (minutes: number) => `${minutes} min`;

export function NowBar({open = true, now = Date.now, bottomInset = 0, style, ...live}: NowBarProps) {
  const {colors} = useTheme();
  /* The caller clears the job in the same render that closes the bar: on its way out it keeps what it last showed. */
  const last = React.useRef(live);
  if (open) last.current = live;
  const {mounted, rise} = useOverlayMotion(open);
  if (!mounted) return null;
  const {label, regionLabel} = last.current;
  return (
    <Animated.View {...webProps({role: 'region', 'aria-label': regionLabel ?? label, 'aria-hidden': open ? undefined : true, inert: open ? undefined : true})}
      pointerEvents={open ? 'auto' : 'none'} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[styles.bar, {backgroundColor: colors.surfaceContainerHigh, borderTopColor: colors.outlineVariant, paddingBottom: bottomInset}, rise(16), style]}>
      <Job {...last.current} now={now} />
    </Animated.View>
  );
}

function Job({label, title, detail, since, formatElapsed = minutesText, icon, onPress, action, accessibilityLabel, now}: Omit<NowBarProps, 'open' | 'now'> & {now: () => number}) {
  const {colors, shape, typescale} = useTheme();
  const minutes = useClockValue(() => minutesSince(since, now()));
  const time = detail ?? (minutes === null ? null : formatElapsed(minutes));
  const name = accessibilityLabel ?? nowBarName(label, title, time);
  const text = (
    <>
      {icon ? <Icon name={icon} size={20} color={colors.primary} /> : null}
      {/* One run of text, so a long title wraps like a sentence instead of pushing each part to a line of its own. */}
      <Text style={[typescale.bodyMedium, styles.words, {color: colors.onSurface}]}>
        <Text style={[typescale.labelLarge, {color: colors.primary}]}>{label}</Text>
        {'  '}
        <Text>{title}</Text>
        {time ? <>{'  '}<Text style={[styles.figures, {color: colors.onSurfaceVariant}]}>{time}</Text></> : null}
      </Text>
    </>
  );
  return (
    <View style={styles.row}>
      {onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={name} style={[styles.job, {borderRadius: shape.small}]}>
          {({pressed, hovered, focused}: PressState) => (<>
            <StateLayer color={colors.onSurface} radius={shape.small} pressed={pressed} hovered={hovered} focused={focused} />
            {text}
          </>)}
        </Pressable>
      ) : (
        <View style={styles.job}>
          {accessibilityLabel ? <ScreenReaderOnly>{accessibilityLabel}</ScreenReaderOnly> : null}
          <View style={styles.still} {...(accessibilityLabel ? HIDDEN : {})}>{text}</View>
        </View>
      )}
      {action ? (
        <View style={styles.action}><Button variant="tonal" onPress={action.onPress} icon={action.icon ? <Icon name={action.icon} size={18} /> : undefined}
          {...(action.accessibilityLabel ? {accessibilityLabel: action.accessibilityLabel} : {})}>
          {action.label}
        </Button></View>
      ) : null}
    </View>
  );
}

/** Drawn, and said in other words beside it. */
const HIDDEN = {'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants'} as const;
const styles = StyleSheet.create({
  bar: {alignSelf: 'stretch', borderTopWidth: StyleSheet.hairlineWidth},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingVertical: 4, paddingStart: 8, paddingEnd: 16},
  /* The text takes what the action leaves, and wraps: the action never leaves the row. */
  job: {flex: 1, minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 4},
  words: {flex: 1, minWidth: 0},
  /* A button aligns itself to the top of a row: the box is what the row centres. */
  action: {flexDirection: 'row', flexShrink: 1, maxWidth: '50%'},
  still: {flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8},
  figures: {fontVariant: ['tabular-nums']},
});
