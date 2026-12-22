import React from 'react';
import {Platform, StyleSheet} from '../../rn';
import type {LayoutChangeEvent, ViewStyle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {useMotionValue} from '../useMotionValue';
import {FULL, PRESSED, SQUARE, radiusAt, shapeStops} from './buttonShape';
import type {ButtonSizeSpec} from './buttonSizes';
import {GroupItemContext} from './groupItem';

const LOGICAL = ['borderTopStartRadius', 'borderTopEndRadius', 'borderBottomStartRadius', 'borderBottomEndRadius'] as const;
const PHYSICAL = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'] as const;
const CORNERS = ['borderRadius', ...LOGICAL, ...PHYSICAL] as const;

/** The corner radii in a caller's `style`, or undefined when it sets none. */
function cornersOf(style: object | undefined): ViewStyle | undefined {
  if (!style) return undefined;
  const flat = (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;
  const own = CORNERS.filter((k) => flat[k] !== undefined).map((k) => [k, flat[k]]);
  return own.length ? (Object.fromEntries(own) as ViewStyle) : undefined;
}

const ownsAll = (c: ViewStyle | undefined) =>
  !!c && (c.borderRadius !== undefined || [LOGICAL, PHYSICAL].some((keys) => keys.every((k) => c[k] !== undefined)));

type Handlers = {onPressIn?: (e: any) => void; onPressOut?: (e: any) => void; onLayout?: (e: LayoutChangeEvent) => void};
type Options = {
  spec: ButtonSizeSpec;
  shape: 'round' | 'square';
  selected?: boolean;
  disabled: boolean;
  style: object | undefined;
  /** The caller's own handlers, called after this hook's. */
  handlers?: Handlers;
};

/**
 * The M3 Expressive shape of a Button or ToggleButton: a full or square corner at rest, tighter while pressed, the
 * other of the two while selected. In a connected ButtonGroup only the inner corners move.
 *
 * It returns plain numbers and renders the button once a frame while the shape moves (a press takes about 200ms). The
 * root needs a function `style`, which an Animated component does not take, and an Animated radius would render it each
 * frame as well, both under react-native-web and on Fabric. At rest there is no Animated component to pay for.
 *
 * A corner set by the caller's `style` always wins, and a caller that sets all four gets no morph.
 */
export function useButtonShape({spec, shape, selected = false, disabled, style, handlers}: Options) {
  const {shape: corner, motion} = useTheme();
  const group = React.useContext(GroupItemContext);
  const joined = group?.joined;
  /* The drawn height, for the moment a full corner starts to move. The web reads it from the press: a layout handler there
     is one observed element and one extra measure for every button on the page. */
  const height = React.useRef(0);
  const measures = Platform.OS !== 'web' || !!group?.onLayout || !!handlers?.onLayout;
  const [pressed, setPressed] = React.useState(false);
  // A button disabled under the finger may never hear the release.
  if (disabled && pressed) setPressed(false);

  const own = cornersOf(style);
  const rest = joined ? (selected ? FULL : SQUARE) : selected === (shape === 'square') ? FULL : SQUARE;
  const target = pressed && !ownsAll(own) ? PRESSED : rest;
  const value = useMotionValue(target, {spring: motion.spring.standardFastSpatial, kind: 'spatial'});
  const [at, setAt] = React.useState(target);
  React.useEffect(() => {
    const id = value.addListener(({value: v}) => setAt(v));
    return () => value.removeListener(id);
  }, [value]);

  let radius: number;
  let corners = own;
  if (joined) {
    /* Half the minimum height, not `shape.full`: beside a 9999dp corner CSS scales all four down together, and the
       inner ones vanish. */
    const {half, square} = shapeStops(corner, spec, spec.height);
    const outer = shape === 'square' ? square : half;
    radius = radiusAt(at, {pressed: Math.min(corner.extraSmall, outer), square: Math.min(corner.small, outer), half: outer, full: outer});
    if (own?.borderRadius === undefined) {
      const start = joined.start ? outer : radius;
      const end = joined.end ? outer : radius;
      corners = {borderTopStartRadius: start, borderBottomStartRadius: start, borderTopEndRadius: end, borderBottomEndRadius: end, ...own};
    }
  } else {
    radius = radiusAt(at, shapeStops(corner, spec, height.current || spec.height));
  }

  return {
    radius,
    /** Corners that differ from `radius`. Every layer drawn over the container takes them too. */
    corners,
    /** For the root, before the caller's `style`. Buttons joined in a line share its height. */
    box: {borderRadius: radius, ...corners, ...(joined ? {alignSelf: 'stretch' as const} : null)},
    handlers: {
      onPressIn: (e: any) => {
        height.current = e?.currentTarget?.offsetHeight || height.current;
        setPressed(true);
        handlers?.onPressIn?.(e);
      },
      onPressOut: (e: any) => { setPressed(false); handlers?.onPressOut?.(e); },
      ...(measures ? {
        onLayout: (e: LayoutChangeEvent) => {
          height.current = e.nativeEvent.layout.height;
          group?.onLayout?.(e);
          handlers?.onLayout?.(e);
        },
      } : null),
    },
  };
}
