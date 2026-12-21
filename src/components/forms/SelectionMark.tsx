import React from 'react';
import {Animated} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {useMotionValue} from '../useMotionValue';

/** The size the mark grows from. Close to full size on purpose: a tick is made many times a day, so it stays subtle. */
const FROM = 0.6;

interface MarkProps {
  children?: React.ReactNode;
  style?: object | undefined;
}

function Mark({appear, children, style}: MarkProps & {appear: boolean}) {
  const {motion} = useTheme();
  /* `useMotionValue` never animates on mount, so an appearing mark mounts at its start and moves right after. */
  const [shown, setShown] = React.useState(!appear);
  React.useEffect(() => setShown(true), []);
  const scale = useMotionValue(shown ? 1 : FROM, {spring: motion.spring.standardFastSpatial, kind: 'spatial', native: true});
  const opacity = useMotionValue(shown ? 1 : 0, {spring: motion.spring.standardFastEffects, kind: 'effects', native: true});
  return <Animated.View testID="selection-mark" style={[style, {opacity, transform: [{scale}]}]}>{children}</Animated.View>;
}

/**
 * The mark of a Checkbox or Radio. Turned on, it grows from 0.6 while it fades in; under reduced motion it only
 * fades. A control that is on when it first renders shows its mark at rest.
 *
 * Turned off, it goes at once: the fill or ring it sits on changes at once too, and a mark that faded out would be
 * an on-primary glyph over the page. In a radio group the only thing that moves is then the new choice.
 */
export function SelectionMark({on, children, style}: MarkProps & {on: boolean}) {
  const mounted = React.useRef(false);
  React.useEffect(() => { mounted.current = true; }, []);
  return on ? <Mark appear={mounted.current} style={style}>{children}</Mark> : null;
}
