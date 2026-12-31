import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {Button} from '../buttons/Button';
import {IconButton} from '../buttons/IconButton';
import {ButtonLayerColor} from '../buttons/layerColor';
import {useAnnounce} from '../navigation/useAnnounce';
import {textOf} from '../navigation/screenReader.js';
import {bannerColors} from './bannerTones.js';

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
 * Tone picks the container role and the action colour: `success`, `warning` and `error` draw their actions in the
 * container's own on-colour, `info` in `primary`. Where that colour would drop under 4.5:1 while the button is pressed,
 * the other of the two is used, and where neither reads the pressed layer turns black or white (`bannerTones.js`).
 *
 * Only `error` is announced assertively. A banner rendered on first paint is not news; making every tone an alert would
 * interrupt the screen reader on every page load.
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
  const theme = useTheme();
  const {typescale, shape} = theme;
  const {container: bg, words: fg, icon: ic, action, layer} = bannerColors(tone, theme.colors);
  /* A text `Button` paints its label and state layer in `primary`, so the actions read a theme where that is the tone's
     action colour (`bannerTones.js`). */
  const actionTheme = {...theme, colors: {...theme.colors, primary: action}};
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
          <ThemeContext.Provider value={actionTheme}>
            <ButtonLayerColor.Provider value={layer}>
              {shown.map((a, i) => <Button key={i} variant="text" onPress={a.onPress}>{a.label}</Button>)}
            </ButtonLayerColor.Provider>
          </ThemeContext.Provider>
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
