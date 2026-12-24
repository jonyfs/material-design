import React from 'react';
import {Animated, I18nManager, Platform, useReducedMotion} from '../../rn';
import {isRtlElement} from '../../rtl';
import {useTheme} from '../../theme/ThemeContext';
import {toRNSpring} from '../../theme/spring.js';

const native = Platform.OS !== 'web';
/** Half a dp is not visible: end there, so the width does not wait for the tail of the spring. */
const REST = {restDisplacementThreshold: 0.5, restSpeedThreshold: 10};

/**
 * Carries the icon of an extended FAB to the place it has in the other width, so the one change of width does not move it.
 * It travels while the FAB is wide, inside the container: before the width shrinks, and after it grew.
 *
 * How far depends on the edge the FAB is pinned to, which only the layout knows. So when `expanded` flips, both widths are laid
 * out and measured before anything is painted (updates from a layout effect are synchronous, and so are the reads, on the web
 * and on Fabric). Without a readable position, or under reduced motion, nothing travels.
 */
export function useFabTravel(expanded: boolean, canCollapse: boolean) {
  const {motion} = useTheme();
  const reduced = useReducedMotion();
  /** A still box around the travelling icon: its own transform must not count in a measurement. */
  const slot = React.useRef<any>(null);
  const x = React.useRef(new Animated.Value(0)).current;
  const [phase, setPhase] = React.useState<'rest' | 'probe' | 'moving'>('rest');
  const [rtl, setRtl] = React.useState<boolean>(I18nManager.isRTL);
  const was = React.useRef(expanded);
  const trip = React.useRef({wide: 0, delta: 0, midway: false});
  /** Which flight is under way: the end of an older one changes nothing. */
  const flight = React.useRef(0);
  const left = (): number | undefined => slot.current?.getBoundingClientRect?.().left;

  React.useLayoutEffect(() => {
    if (was.current === expanded) return;
    was.current = expanded;
    setRtl(isRtlElement(slot.current, I18nManager.isRTL));
    const wide = left();
    trip.current.midway = phase === 'moving';
    flight.current += 1;
    x.stopAnimation();
    if (reduced || !canCollapse || wide === undefined) {
      x.setValue(0);
      setPhase('rest');
      return;
    }
    trip.current.wide = wide;
    setPhase('probe');
  }, [expanded]);

  React.useLayoutEffect(() => {
    const {wide, midway} = trip.current;
    if (phase === 'probe') {
      trip.current.delta = (left() ?? wide) - wide;
      if (!midway) x.setValue(expanded ? trip.current.delta : 0);
      /* Deliberate: the narrow layout was measured just above, and the flight has to start before it is painted. */
      // eslint-disable-next-line react-hooks/set-state-in-effect -- second layout pass of a measurement, see above
      setPhase('moving');
    } else if (phase === 'moving') {
      const toValue = expanded ? 0 : trip.current.delta;
      const mine = flight.current;
      Animated.spring(x, {toValue, ...toRNSpring(motion.spring.standardFastSpatial), ...REST, useNativeDriver: native})
        .start(({finished}: {finished: boolean}) => {
          if (mine !== flight.current) return;
          /* Cut short by the label going away, which unmounts the travelling view: the flight is over all the same. */
          if (!finished) x.setValue(toValue);
          setPhase('rest');
        });
    }
  }, [phase]);
  React.useEffect(() => () => x.stopAnimation(), [x]);

  return {slot, rtl, probing: phase === 'probe', moving: phase === 'moving', travel: {transform: [{translateX: x}]}};
}
