import React from 'react';
import {View, Text, StyleSheet, Platform, AccessibilityInfo, findNodeHandle} from '../../rn';
import {webProps, webStyle} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {Button} from '../buttons/Button';
import {Banner} from './Banner';
import {Skeleton, SkeletonGroup} from './Skeleton';
import {loadPhase, untilSlow, loadAnnouncement, DEFAULT_SLOW_AFTER_MS, type LoadState, type LoadLabels} from './loadPhase.js';

/**
 * The three states of a page that loads, composed from parts the library already has: a skeleton while it
 * loads, a banner with a retry once it is taking too long, an error view with a retry when it failed, and
 * the real content when it is ready.
 *
 * Every list screen needs all three and each consumer used to build them by hand. The behaviour worth
 * sharing is timing and announcement:
 *
 *   `loading`  skeleton (shaped like the content, see `skeleton`), and a clock starts;
 *   `slow`     after `slowAfterMs` (default 8s) a warning banner says it is taking longer and offers Retry,
 *              the skeleton stays, because the request may still finish;
 *   `error`    `ErrorState` replaces the skeleton;
 *   `ready`    `children`.
 *
 * You pass `state` (`loading`, `error` or `ready`); `slow` is derived from time, never passed. The phase
 * rule is the pure `loadPhase` (unit tested).
 *
 * Announcement: ONE polite status region is mounted from the first render and its text changes with the
 * phase ("Loading", "Still loading...", "Could not load this page."). It is silent for `ready` unless you
 * set `labels.ready`, because the content arriving is the announcement. The skeleton is one busy region
 * with the same "Loading" name and the individual bars are hidden. Reduced motion is handled by the
 * skeleton: its pulse stops when the user asks for less motion. The clock needs no per-second tick.
 *
 * Focus: the Retry button is unmounted by the state change it causes, which would drop keyboard focus to
 * the page. After a Retry, focus moves to the labelled region that holds the page (`labels.region`, default
 * "Page content"), so a keyboard user stays where they were and a screen reader announces the region.
 *
 * All words are props with English defaults.
 */
export interface LoadingStateProps {
  state: LoadState;
  /** Called by the Retry buttons. Without it no Retry button is drawn. */
  onRetry?: () => void;
  /** Time in ms before a loading page counts as slow. 0 turns the slow phase off. Default 8000. */
  slowAfterMs?: number;
  /** Placeholder shown while loading or slow. Default: a rectangle and three text lines. Build one that matches your content. */
  skeleton?: React.ReactNode;
  /** The real content, shown when `state` is `ready`. */
  children?: React.ReactNode;
  labels?: LoadLabels & {region?: string; retry?: string; errorHeadline?: string; errorBody?: string; slowTitle?: string};
  style?: object;
}

export interface ErrorStateProps {
  headline?: string | undefined;
  body?: string | undefined;
  onRetry?: (() => void) | undefined;
  retryLabel?: string;
  /** Tighter spacing, for a card or a section rather than a whole page. */
  compact?: boolean;
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch', gap: 12},
  live: {position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0},
  error: {alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 12},
  errorCompact: {paddingVertical: 24, gap: 8},
  tile: {alignItems: 'center', justifyContent: 'center', marginBottom: 4},
  center: {textAlign: 'center'},
  body: {maxWidth: 320},
});

/**
 * What a page shows when loading failed. Like `EmptyState` with `variant="error"` but without its alert
 * role: inside `LoadingState` the polite status region already announces the failure, and two announcements
 * of one event are noise. Used on its own it is static content, so announce it yourself if it appears late.
 */
export function ErrorState({headline = 'Could not load this', body = 'Something went wrong. Check your connection and try again.', onRetry, retryLabel = 'Retry', compact = false, style}: ErrorStateProps) {
  const {colors, typescale} = useTheme();
  const tile = compact ? 56 : 80;
  return (
    <View style={[styles.error, compact ? styles.errorCompact : null, style]}>
      <View style={[styles.tile, {width: tile, height: tile, borderRadius: tile * 0.3, backgroundColor: colors.errorContainer}]}>
        <Icon name="error" size={compact ? 28 : 40} color={colors.onErrorContainer} />
      </View>
      <Text style={[compact ? typescale.titleMedium : typescale.titleLarge, styles.center, {color: colors.onSurface}]}>{headline}</Text>
      {body ? <Text style={[typescale.bodyMedium, styles.center, styles.body, {color: colors.onSurfaceVariant}]}>{body}</Text> : null}
      {onRetry ? <Button variant="tonal" onPress={onRetry}>{retryLabel}</Button> : null}
    </View>
  );
}

function DefaultSkeleton() {
  return (
    <View style={{gap: 12}}>
      <Skeleton variant="rect" aspectRatio={16 / 7} />
      <Skeleton variant="text" lines={3} />
    </View>
  );
}

export function LoadingState({state, onRetry, slowAfterMs = DEFAULT_SLOW_AFTER_MS, skeleton, children, labels = {}, style}: LoadingStateProps) {
  const {colors} = useTheme();
  const rootRef = React.useRef<React.ComponentRef<typeof View>>(null);
  /* The key of the loading run that went slow. A run is (state, retry count, threshold); comparing keys
     means a new run starts un-slow in the same render instead of showing the old banner for one frame. */
  const [slowRun, setSlowRun] = React.useState('');
  /* Bumped by Retry so the clock restarts even though `state` stays `loading` while a new request runs. */
  const [epoch, setEpoch] = React.useState(0);

  const run = `${state}|${epoch}|${slowAfterMs}`;
  React.useEffect(() => {
    const wait = untilSlow(state, 0, slowAfterMs);
    if (wait === null) return undefined;
    const id = setTimeout(() => setSlowRun(run), wait);
    return () => clearTimeout(id);
  }, [run, state, slowAfterMs]);

  /* After a Retry the pressed button is gone; give focus to the region. Skipped on the first render. */
  React.useEffect(() => {
    if (epoch === 0 || !rootRef.current) return;
    if (Platform.OS === 'web') (rootRef.current as unknown as HTMLElement).focus?.({preventScroll: true});
    else {
      const tag = findNodeHandle(rootRef.current as unknown as React.Component);
      if (tag) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [epoch]);

  const phase = loadPhase(state, slowRun === run ? slowAfterMs : 0, slowAfterMs);
  const retry = onRetry ? () => { setEpoch((n) => n + 1); onRetry(); } : undefined;
  const retryLabel = labels.retry ?? 'Retry';

  return (
    <View
      ref={rootRef}
      accessibilityLabel={labels.region ?? 'Page content'}
      {...webProps({role: 'region', tabIndex: -1})}
      style={[styles.root, {backgroundColor: colors.surface}, webStyle({outlineStyle: 'none'}), style]}>
      {phase === 'ready' ? children : null}
      {phase === 'error' ? (
        <ErrorState headline={labels.errorHeadline} body={labels.errorBody} onRetry={retry} retryLabel={retryLabel} />
      ) : null}
      {phase === 'loading' || phase === 'slow' ? (
        <>
          {phase === 'slow' ? (
            <Banner tone="warning" icon="hourglass_top" title={labels.slowTitle} actions={retry ? [{label: retryLabel, onPress: retry}] : []}>
              {loadAnnouncement('slow', labels)}
            </Banner>
          ) : null}
          <SkeletonGroup label={loadAnnouncement('loading', labels)}>{skeleton ?? <DefaultSkeleton />}</SkeletonGroup>
        </>
      ) : null}
      <Text role="status" accessibilityLiveRegion="polite" style={styles.live}>{loadAnnouncement(phase, labels)}</Text>
    </View>
  );
}
