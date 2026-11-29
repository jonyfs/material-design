import React from 'react';
import {View, Text, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';
import {Icon} from '../core/Icon.tsx';
import {Button} from '../buttons/Button.tsx';

/**
 * What a screen shows when there is nothing to show — and why.
 *
 * The four variants are four different situations, and they differ in what the user can do about it,
 * which is what the actions encode:
 *
 *   `empty`      nothing exists yet          → create the first one
 *   `noResults`  the query matched nothing   → change the query (clear filters)
 *   `error`      loading failed              → retry
 *   `offline`    no connection               → retry, and say that saved data is still reachable
 *
 * A single generic "Nothing here" covers all four and helps with none of them: a user who sees an empty
 * list after a failed request concludes they have no data, which is the most expensive misreading an
 * empty state can cause. So `error` and `offline` get their own icon and colour, and the defaults name the
 * situation rather than the absence.
 *
 * `error` is the only variant drawn in the error role. An empty inbox is not a failure, and colouring it
 * like one teaches users to ignore the red.
 */
export interface EmptyStateProps {
  variant?: 'empty' | 'noResults' | 'error' | 'offline';
  headline?: string;
  body?: string;
  /** Overrides the variant's default Material Symbol. */
  icon?: string;
  action?: {label: string; onPress?: () => void};
  secondaryAction?: {label: string; onPress?: () => void};
  /** Tighter spacing and a smaller icon, for an empty card or list section rather than a whole screen. */
  compact?: boolean;
  style?: object;
}

const DEFAULTS = {
  empty: {icon: 'inbox', headline: 'Nothing here yet', body: 'Items you create will appear here.'},
  noResults: {icon: 'search_off', headline: 'No results', body: 'Try a different search or clear the filters.'},
  error: {icon: 'error', headline: 'Could not load this', body: 'Something went wrong on our side. Try again in a moment.'},
  offline: {icon: 'cloud_off', headline: 'You are offline', body: 'Reconnect to see the latest. Anything saved on this device is still available.'},
};

export function EmptyState({variant = 'empty', headline, body, icon, action, secondaryAction, compact = false, style}: EmptyStateProps) {
  const {colors, typescale} = useTheme();
  const d = DEFAULTS[variant];
  const isError = variant === 'error';
  const tile = compact ? 56 : 80;
  return (
    <View
      accessibilityRole={isError ? 'alert' : undefined}
      style={[styles.root, compact ? styles.compact : null, style]}>
      <View
        style={[styles.tile, {
          width: tile, height: tile, borderRadius: tile * 0.3,
          backgroundColor: isError ? colors.errorContainer : colors.surfaceContainerHigh,
        }]}>
        <Icon name={icon || d.icon} size={compact ? 28 : 40} color={isError ? colors.onErrorContainer : colors.onSurfaceVariant} />
      </View>
      <Text style={[compact ? typescale.titleMedium : typescale.titleLarge, styles.center, {color: colors.onSurface}]}>
        {headline ?? d.headline}
      </Text>
      {(body ?? d.body) ? (
        <Text style={[typescale.bodyMedium, styles.center, styles.body, {color: colors.onSurfaceVariant}]}>{body ?? d.body}</Text>
      ) : null}
      {action || secondaryAction ? (
        <View style={styles.actions}>
          {action ? <Button variant={isError || variant === 'offline' ? 'tonal' : 'filled'} onPress={action.onPress}>{action.label}</Button> : null}
          {secondaryAction ? <Button variant="text" onPress={secondaryAction.onPress}>{secondaryAction.label}</Button> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 12},
  compact: {paddingVertical: 24, gap: 8},
  tile: {alignItems: 'center', justifyContent: 'center', marginBottom: 4},
  center: {textAlign: 'center'},
  /* A measure, not a fixed width: ~40 characters is where a two-line explanation stops reading as a
     paragraph and starts reading as a caption, which is the register an empty state wants. */
  body: {maxWidth: 320},
  actions: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8},
});
