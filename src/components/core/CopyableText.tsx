import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {webStyle} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from './Icon';
import {IconButton} from '../buttons/IconButton';
import {copyText, copyAnnouncement, copyButtonName, copyOutcome} from './clipboard.js';

/**
 * A read-only value, usually an identifier a person has to read out or paste into a support form, with a
 * copy button that confirms in a live region.
 *
 * The announcement is the point. A copy that only changes an icon is invisible to a screen reader, so the
 * component keeps ONE polite status region mounted from the first render (a region that mounts holding its
 * text is not a change and is skipped) and fills it with `copiedLabel` for three seconds after a copy.
 * Sighted users get the icon swapping to a check; nothing is added to the layout, so there is no shift.
 *
 * How copying works. React Native has no clipboard of its own, so the component tries the web clipboard
 * (async API, then the legacy fallback) and then calls `onCopy(value)`, which is where a device app does
 * its own copy (`Clipboard.setStringAsync`) or shows a snackbar. `onCopy` returning false or throwing is a
 * failure and returning true is a success. Returning nothing counts as a success only when the web copy did
 * not fail: after a failed web copy a void callback cannot vouch for it. With no `onCopy`, only a working web
 * clipboard counts. A failure says `failedLabel` instead of claiming a copy that did not occur.
 *
 * Layout. The value and the button wrap: when both do not fit on a line (a long identifier, a large
 * system font) the 48dp button drops below the text instead of overflowing, and a long unbroken value
 * breaks anywhere rather than scrolling the page. The value is selectable by hand as a fallback.
 *
 * All words are props. The defaults are English ("Copy", "Copied", "Could not copy"); pass `copyLabel`,
 * `copiedLabel` and `failedLabel` to localise.
 */
export interface CopyableTextProps {
  /** The text shown and copied. */
  value: string;
  /** What the value is, for example "Support ID". Drawn above the value and added to the button's name. */
  label?: string;
  /** Verb in the button's accessible name. Default "Copy". */
  copyLabel?: string;
  /** Announced after a successful copy. Default "Copied". */
  copiedLabel?: string;
  /** Announced when nothing could be copied. Default "Could not copy". */
  failedLabel?: string;
  /** Runs after the web clipboard attempt. Return false (or throw) to report a failed copy, true for success; returning nothing counts as success unless the web copy failed. On a device this is where the copy happens. */
  onCopy?: (value: string) => void | boolean | Promise<void | boolean>;
  style?: object;
}

const RESET_MS = 3000;

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch', maxWidth: '100%'},
  row: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4},
  value: {flexShrink: 1, minWidth: 0, maxWidth: '100%', paddingVertical: 4},
  live: {position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0},
});

export function CopyableText({value, label, copyLabel = 'Copy', copiedLabel = 'Copied', failedLabel = 'Could not copy', onCopy, style}: CopyableTextProps) {
  const {colors, typescale} = useTheme();
  const [state, setState] = React.useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const press = async () => {
    const web = await copyText(value);
    let result: unknown;
    if (onCopy) {
      try {
        result = await onCopy(value);
      } catch {
        result = 'threw';
      }
    }
    const ok = copyOutcome(web, result, !!onCopy);
    setState(ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), RESET_MS);
  };

  return (
    <View style={[styles.root, style]}>
      {label ? <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{label}</Text> : null}
      <View style={styles.row}>
        <Text selectable style={[typescale.bodyLarge, styles.value, webStyle({overflowWrap: 'anywhere'}), {color: colors.onSurface}]}>{value}</Text>
        <IconButton
          variant="standard"
          size={48}
          accessibilityLabel={copyButtonName(copyLabel, label)}
          onPress={press}
          selected={state === 'copied'}
          icon={<Icon name={state === 'copied' ? 'check' : 'content_copy'} />}
        />
      </View>
      <Text role="status" accessibilityLiveRegion="polite" style={styles.live}>{copyAnnouncement(state, {copied: copiedLabel, failed: failedLabel})}</Text>
    </View>
  );
}
