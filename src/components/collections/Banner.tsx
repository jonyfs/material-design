import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {Button} from '../buttons/Button';
import {IconButton} from '../buttons/IconButton';
import {useAnnounce} from '../navigation/useAnnounce';
import {textOf} from '../navigation/screenReader.js';

/**
 * A persistent, inline message about the state of a surface — M3's banner.
 *
 * The difference from `Snackbar` is the whole reason both exist: a snackbar is a transient report of
 * something that JUST HAPPENED and leaves on a timer; a banner describes a condition that is STILL TRUE
 * ("your trial ends in 3 days", "sync is paused") and stays until the condition changes or the user acts.
 * Putting a still-true condition in a snackbar means it disappears while it is still true.
 *
 * It sits in the layout — top of the content, below the app bar — and pushes content down rather than
 * overlaying it, so nothing it covers becomes unreachable.
 *
 * Tone picks the container role, and only `error` is announced assertively. A banner rendered on first
 * paint is not news; making every tone an alert would interrupt the screen reader on every page load.
 * iOS has no live regions, so there the title and the text children are spoken: each time they change, and for
 * `error` also when the banner appears.
 */
export interface BannerProps {
  tone?: 'info' | 'success' | 'warning' | 'error';
  /** Material Symbol; defaults by tone. Pass `null` for none. */
  icon?: string | null;
  title?: string | undefined;
  /** Accessible name of the dismiss button. */
  dismissLabel?: string;
  children?: React.ReactNode;
  /** At most two. M3 banners carry one or two actions; a third is a dialog. */
  actions?: {label: string; onPress?: () => void}[];
  /** Adds a close control. Omit for conditions the user must resolve rather than dismiss. */
  onDismiss?: () => void;
  style?: object;
}

const ICON = {info: 'info', success: 'check_circle', warning: 'warning', error: 'error'};

export function Banner({tone = 'info', icon, title, children, actions = [], onDismiss, dismissLabel = 'Dismiss', style}: BannerProps) {
  const {colors, typescale, shape} = useTheme();
  /* No `warning` role exists in M3, so warning borrows tertiary — the palette's accent family — rather
     than inventing an amber that would not follow the theme. Success borrows secondary for the same
     reason. Both are container/on-container pairs, so they hold AA in every palette. */
  const SKIN = {
    info: [colors.surfaceContainerHigh, colors.onSurface, colors.primary],
    success: [colors.secondaryContainer, colors.onSecondaryContainer, colors.onSecondaryContainer],
    warning: [colors.tertiaryContainer, colors.onTertiaryContainer, colors.onTertiaryContainer],
    error: [colors.errorContainer, colors.onErrorContainer, colors.onErrorContainer],
  };
  const [bg, fg, ic] = SKIN[tone];
  const glyph = icon === null ? null : icon || ICON[tone];
  const shown = actions.slice(0, 2);
  useAnnounce([title, textOf(children, [Text])].filter(Boolean).join('. '), {onMount: tone === 'error'});
  return (
    <View
      /* `status`, not `summary`: react-native-web renders `summary` as `<section role="region">`, which axe rejects
         (aria-allowed-role), and a polite live region is exactly what `status` means. */
      role={tone === 'error' ? 'alert' : 'status'}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      style={[styles.root, {backgroundColor: bg, borderRadius: shape.medium}, style]}>
      <View style={styles.row}>
        {glyph ? <Icon name={glyph} size={24} color={ic} /> : null}
        <View style={styles.text}>
          {title ? <Text style={[typescale.titleSmall, {color: fg}]}>{title}</Text> : null}
          {children ? <Text style={[typescale.bodyMedium, {color: fg}]}>{children}</Text> : null}
        </View>
        {onDismiss ? (
          <IconButton variant="standard" onPress={onDismiss} accessibilityLabel={dismissLabel} icon={<Icon name="close" color={fg} />} />
        ) : null}
      </View>
      {shown.length ? (
        <View style={styles.actions}>
          {/* Keyed by position: two actions may share a label, and the list is at most two long and never reordered. */}
          {shown.map((a, i) => <Button key={i} variant="text" onPress={a.onPress}>{a.label}</Button>)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {paddingTop: 12, paddingBottom: 8, paddingStart: 16, paddingEnd: 8, gap: 4},
  row: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
  text: {flex: 1, minWidth: 0, gap: 2, paddingTop: 2, paddingEnd: 8},
  /* Trailing-aligned with `flex-end`, which already flips under RTL because the row is a flex row. */
  actions: {flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 4},
});
