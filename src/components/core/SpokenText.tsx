import React from 'react';
import {Text, Platform} from '../../rn';
import {webStyle} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import {spokenProps, VISUALLY_HIDDEN_STYLE} from './spokenMap.js';

/**
 * Text for the eye that is announced differently: "13:05" shown, "one oh five PM" spoken.
 *
 * Dates, durations and amounts often read badly when a screen reader says them literally ("one three
 * colon zero five"). `SpokenText` draws `shown` and exposes `spoken` instead; the shown text is hidden
 * from assistive technology so nothing is announced twice. Native uses one accessible element with an
 * `accessibilityLabel`; the web keeps the shown text `aria-hidden` and adds a visually hidden node,
 * because an `aria-label` on an inline element is not dependable.
 *
 * `ScreenReaderOnly` (also exported as `VisuallyHidden`) renders text nobody sees and everybody
 * hears, for context a sighted user gets from layout, such as "Selected" beside a highlighted row. It
 * is a 1dp clipped box, so it takes no space and cannot cause layout shift.
 */
export interface SpokenTextProps {
  /** What is drawn. */
  shown: string;
  /** What assistive technology says instead. Omit to expose the shown text as it is. */
  spoken?: string;
  style?: object;
}

export interface ScreenReaderOnlyProps {
  children?: React.ReactNode;
}

export function ScreenReaderOnly({children}: ScreenReaderOnlyProps) {
  return <Text style={webStyle({...VISUALLY_HIDDEN_STYLE, whiteSpace: 'nowrap', clip: 'rect(0, 0, 0, 0)'})}>{children}</Text>;
}

/** Same component under the name web developers search for. */
export const VisuallyHidden = ScreenReaderOnly;

export function SpokenText({shown, spoken, style}: SpokenTextProps) {
  const {colors, typescale} = useTheme();
  const p = spokenProps(spoken, Platform.OS);
  return (
    <Text style={[typescale.bodyLarge, {color: colors.onSurface}, style]} {...(p.container as object)}>
      <Text {...(p.shown as object)}>{shown}</Text>
      {p.hiddenText ? <ScreenReaderOnly>{p.hiddenText}</ScreenReaderOnly> : null}
    </Text>
  );
}
