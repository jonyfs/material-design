import React from 'react';
import {View, Text, StyleSheet, useWindowDimensions} from '../../rn';
import {webProps} from '../../webStyle';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {FittedText} from './FittedText';
import {Icon} from './Icon';
import {ScreenReaderOnly} from './SpokenText';
import {inverseColors} from './inverseTheme.js';

/**
 * The one thing that matters on a screen now: the next appointment, the order on its way, the class about to start.
 *
 * It stands out by its surface, not by size alone: `inverseSurface`, with `inverseOnSurface` text and `inversePrimary` as
 * the only accent. That works once. Two of them on a screen cancel each other, and so does a filled button beside it;
 * for everything else there is `Card`.
 *
 * Reading order is fixed: overline and `meta`, headline, title, supporting lines, the slot, footer lines, the notice, the
 * actions. Each part is optional except the overline, which is the heading a screen reader finds the block by. The same
 * card runs through its states (next, arrived, in progress, nothing left) by changing what it is given.
 *
 * What is put INSIDE is drawn for this surface too: the children, a node in `meta` and the buttons read a theme whose
 * roles answer from the inverse ones (`inverseTheme.js`), so a `Countdown`, a `LinearProgress` or a `DayTape` needs
 * nothing special. Status colours have no inverse: `error` is the text colour here, so say it in words. A menu or a sheet opened by something inside takes these roles too: open it from outside the card.
 *
 * The headline is one line and steps down the type scale before it is cut (`FittedText`): a clock time, a price, not a
 * sentence. The card itself is not a live region, so a text in `meta` that ticks is silent (a `Countdown` keeps its own announcements). A change of state that the user did not cause
 * is for the app to announce.
 */
export interface HighlightAction {
  label: string;
  onPress?: () => void;
  /** Symbol name, drawn before the label. */
  icon?: string;
  /** Default: `filled` for the first action, `outlined` for the others. Keep one filled at most, or none when nothing is urgent. */
  variant?: 'filled' | 'outlined' | 'text';
  disabled?: boolean;
  /** When the label alone does not say what it acts on. It has to contain the label. */
  accessibilityLabel?: string;
}
export interface HighlightCardProps {
  /** What this is: "Next", "Arrived at 10:24". The heading of the block. */
  overline: string;
  /** At the end of the first line, in the accent: "in 12 min", or a node such as a `Countdown`. */
  meta?: React.ReactNode;
  /** The largest text: a time, an amount. One line. */
  headline?: string;
  title?: string;
  /** Lines under the title. */
  supporting?: string[];
  /** The slot, between the supporting and the footer lines. */
  children?: React.ReactNode;
  /** Quieter lines under the slot: a summary, a deadline. */
  footer?: string[];
  /** Something about the data itself, with a way out: "Offline. Data from 10:12." and Try again. */
  notice?: {text: string; icon?: string; action?: {label: string; onPress: () => void}};
  actions?: HighlightAction[];
  /** Draws still placeholders in the shape of overline, headline (at its largest size), title, one supporting line and an action, and nothing else. */
  loading?: boolean;
  /** Spoken while loading. */
  loadingLabel?: string;
  /** Level of the overline as a heading on the web. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  style?: object;
}

const HEADLINE = ['displayLarge', 'displayMedium', 'displaySmall', 'headlineLarge', 'headlineMedium', 'headlineSmall'];
/** `Button` size `s`, which grows only when its label no longer fits. */
const ACTION = 40;

export function HighlightCard({loading = false, style, ...content}: HighlightCardProps) {
  const theme = useTheme();
  const inner = React.useMemo(() => ({...theme, colors: inverseColors(theme.colors)}), [theme]);
  return (
    <ThemeContext.Provider value={inner}>
      <View {...webProps({'aria-busy': loading || undefined})} accessibilityState={{busy: loading}} style={[styles.root, {backgroundColor: inner.colors.surface, borderRadius: theme.shape.extraLarge}, style]}>
        {loading ? <Placeholder label={content.loadingLabel ?? 'Loading'} /> : <Content {...content} />}
      </View>
    </ThemeContext.Provider>
  );
}

function Content({overline, meta, headline, title, supporting = [], children, footer = [], notice, actions = [], headingLevel = 2}: HighlightCardProps) {
  const {colors, typescale} = useTheme();
  const ink = {color: colors.onSurface};
  return (
    <>
      <View style={styles.first}>
        <Text accessibilityRole="header" {...webProps({'aria-level': headingLevel})} style={[typescale.labelLarge, styles.shrink, ink]}>{overline}</Text>
        {typeof meta === 'string' || typeof meta === 'number'
          ? <Text style={[typescale.labelLarge, styles.shrink, styles.figures, {color: colors.primary}]}>{meta}</Text> : meta}
      </View>
      {headline ? <FittedText roles={HEADLINE} style={[styles.figures, ink]}>{headline}</FittedText> : null}
      {title ? <Text style={[typescale.titleLarge, ink]}>{title}</Text> : null}
      {supporting.map((line, i) => <Text key={i} style={[typescale.bodyLarge, ink]}>{line}</Text>)}
      {children ? <View style={styles.slot}>{children}</View> : null}
      {footer.map((line, i) => <Text key={i} style={[typescale.bodyMedium, styles.figures, ink]}>{line}</Text>)}
      {notice ? (
        <View style={styles.notice}>
          <View style={styles.noticeText}>
            {notice.icon ? <Icon name={notice.icon} size={20} color={colors.onSurface} /> : null}
            <Text style={[typescale.bodyMedium, styles.shrink, ink]}>{notice.text}</Text>
          </View>
          {notice.action ? <Button variant="text" maxSlop={ROW_SLOP} onPress={notice.action.onPress}>{notice.action.label}</Button> : null}
        </View>
      ) : null}
      {actions.length ? (
        <View style={styles.actions}>
          {actions.map((a, i) => (
            <Button key={a.label} variant={a.variant ?? (i === 0 ? 'filled' : 'outlined')} disabled={a.disabled ?? false} maxSlop={ROW_SLOP}
              icon={a.icon ? <Icon name={a.icon} size={18} /> : undefined} onPress={a.onPress}
              {...(a.accessibilityLabel ? {accessibilityLabel: a.accessibilityLabel} : {})}>
              {a.label}
            </Button>
          ))}
        </View>
      ) : null}
    </>
  );
}

/** The heights are those of the content it stands for, so what is below does not move when the data arrives. */
function Placeholder({label}: {label: string}) {
  const {colors, shape, typescale} = useTheme();
  /* The system's text size, which grows the text this stands for. Always 1 on the web, where the browser zooms the page. */
  const scale = useWindowDimensions().fontScale || 1;
  const bar = (width: `${number}%`, height: number, line = height) => (
    <View style={{height: line, justifyContent: 'center'}}>
      <View style={{width, height, borderRadius: shape.small, backgroundColor: colors.secondaryContainer}} />
    </View>
  );
  const line = (role: 'labelLarge' | 'displayLarge' | 'titleLarge' | 'bodyLarge') => Number(typescale[role].lineHeight) * scale;
  return (
    <>
      <ScreenReaderOnly>{label}</ScreenReaderOnly>
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.placeholder}>
        {bar('32%', 12 * scale, line('labelLarge'))}
        {bar('56%', 48 * scale, line('displayLarge'))}
        {bar('72%', 18 * scale, line('titleLarge'))}
        {bar('48%', 14 * scale, line('bodyLarge'))}
        <View style={styles.actions}><View style={{width: '44%', height: Math.max(ACTION, line('labelLarge') + 8), borderRadius: shape.full, backgroundColor: colors.secondaryContainer}} /></View>
      </View>
    </>
  );
}

/* Rows of actions are 8dp apart when they wrap: each one reaches half of that. */
const ROW_SLOP = {top: 4, bottom: 4};
const styles = StyleSheet.create({
  root: {alignSelf: 'stretch', padding: 20, gap: 4},
  placeholder: {gap: 4},
  first: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16},
  shrink: {flexShrink: 1},
  figures: {fontVariant: ['tabular-nums']},
  slot: {marginVertical: 12},
  notice: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8},
  /* The icon stays beside its words when the action goes to the next line. */
  noticeText: {flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
});
