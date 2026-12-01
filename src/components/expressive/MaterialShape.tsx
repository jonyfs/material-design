import React from 'react';
import {View, Platform, useReducedMotion} from '../../rn';
import {Svg, Path, ClipPath, Defs, G} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';

/**
 * MaterialShape — the Material 3 Expressive shape library, for React Native.
 *
 * Compose ships ~35 named shapes that components can wear and MORPH between. The geometry here is
 * identical to the web build and runtime-agnostic: every shape is a POLAR RADIUS FUNCTION r(θ)
 * sampled at a fixed number of angles and turned into a closed cubic path. Because every shape has
 * the same point count in the same order, morphing is a plain lerp of the sampled points — real
 * geometric interpolation, not a radius trick.
 *
 * ── What changes on React Native ───────────────────────────────────────────────
 * The output is an SVG path string either way, so the SHAPES are the same. Two things differ:
 *
 *   · Drawing needs `react-native-svg` (routed through ../../svg.jsx). This is one of only three
 *     components in the library that takes a drawing dependency.
 *   · CLIPPING ARBITRARY CONTENT IS NOT POSSIBLE in pure RN. On the web `clip-path: path(…)` clips
 *     any element. react-native-svg can clip SVG content but not RN views, so clipping a photo to a
 *     clover needs `@react-native-masked-view/masked-view` — a second dependency this library does
 *     not take on your behalf. `children` therefore works on web, and on device warns once and
 *     renders unclipped rather than silently producing a rectangle you might not notice. The mask
 *     recipe is in the prompt file.
 *
 * The names and the visual families follow the published library. The exact control points do not —
 * Google has not published the polygon data. Treat these as faithful recreations.
 */

const N = 128;
const TAU = Math.PI * 2;

/* The types the geometry runs on. Written out because the file has to pass `strict` + `noImplicitAny`
   in a consuming app: every primitive below is a factory returning a function, and untyped, each of
   their parameters was an implicit `any`. */
/** A point in the shape's normalised space. */
type Pt = [number, number];
/** A polar radius function: angle in radians → radius. */
type Radius = (t: number) => number;
/** A post-process over the sampled points (clamp, shear, quantize, squash). */
type Post = (pts: Pt[]) => Pt[];
interface ShapeDef { r: Radius; post?: Post; }

/* ---------- radius primitives ---------- */

const superellipse = (n: number, a = 1, b = 1): Radius => (t) => {
  const c = Math.abs(Math.cos(t) / a) ** n + Math.abs(Math.sin(t) / b) ** n;
  return c ** (-1 / n);
};

const polygon = (k: number, rot = 0, round = 0): Radius => (t) => {
  const seg = TAU / k;
  const a = ((t + rot) % seg + seg) % seg;
  const r = Math.cos(Math.PI / k) / Math.cos(a - Math.PI / k);
  return r * (1 - round) + round;
};

const lobes = (k: number, amp: number, rot = 0): Radius => (t) => 1 - amp + amp * Math.cos(k * (t + rot));

const star = (k: number, inner: number, rot = 0): Radius => (t) => {
  const seg = TAU / k;
  const a = ((t + rot) % seg + seg) % seg;
  const u = Math.abs((a / seg) * 2 - 1);
  return inner + (1 - inner) * u;
};

const softStar = (k: number, inner: number, power = 3): Radius => (t) => {
  const u = Math.abs(Math.cos((k * t) / 2)) ** power;
  return inner + (1 - inner) * u;
};

const mul = (...fns: Radius[]): Radius => (t) => fns.reduce((acc, fn) => acc * fn(t), 1);

/* ---------- point post-processing ---------- */

const clampBottom = (yMin: number): Post => (pts) => pts.map(([x, y]): Pt => [x, Math.max(y, yMin)]);
const shearX = (k: number): Post => (pts) => pts.map(([x, y]): Pt => [x + k * y, y]);
const quantize = (step: number): Post => (pts) => pts.map(([x, y]): Pt => [Math.round(x / step) * step, Math.round(y / step) * step]);
const squashY = (k: number): Post => (pts) => pts.map(([x, y]): Pt => [x, y * k]);

/* ---------- the library ---------- */

const SHAPES = {
  circle: {r: () => 1},
  square: {r: superellipse(8)},
  squircle: {r: superellipse(4)},
  slanted: {r: superellipse(5), post: shearX(0.2)},
  arch: {r: (t: number) => (Math.sin(t) < 0 ? superellipse(2)(t) : superellipse(10)(t))},
  fan: {r: (t: number) => (Math.cos(t) > 0 && Math.sin(t) < 0 ? superellipse(2)(t) : superellipse(9)(t))},
  semicircle: {r: superellipse(2.4), post: clampBottom(-0.02)},
  oval: {r: superellipse(2, 1, 0.68)},
  pill: {r: superellipse(8, 1, 0.5)},
  triangle: {r: polygon(3, -Math.PI / 2, 0.1)},
  diamond: {r: polygon(4, 0, 0.14)},
  pentagon: {r: polygon(5, -Math.PI / 2, 0.1)},
  gem: {r: polygon(6, 0, 0.12), post: squashY(0.86)},
  sunny: {r: lobes(8, 0.06)},
  verySunny: {r: lobes(8, 0.13)},
  cookie4: {r: lobes(4, 0.17)},
  cookie6: {r: lobes(6, 0.14)},
  cookie7: {r: lobes(7, 0.13)},
  cookie9: {r: lobes(9, 0.11)},
  cookie12: {r: lobes(12, 0.08)},
  clover4: {r: lobes(4, 0.24)},
  clover8: {r: lobes(8, 0.22)},
  flower: {r: lobes(6, 0.26)},
  burst: {r: star(12, 0.72)},
  softBurst: {r: softStar(10, 0.76)},
  boom: {r: star(15, 0.62)},
  softBoom: {r: softStar(15, 0.74)},
  puffy: {r: mul(superellipse(2.6), lobes(4, 0.14))},
  puffyDiamond: {r: mul(polygon(4, 0, 0.32), lobes(4, 0.1, Math.PI / 4))},
  ghostish: {r: (t: number) => (Math.sin(t) < 0 ? superellipse(2)(t) : lobes(3, 0.12)(t))},
  pixelCircle: {r: () => 1, post: quantize(0.25)},
  pixelTriangle: {r: polygon(3, -Math.PI / 2, 0.1), post: quantize(0.28)},
  bun: {r: superellipse(6, 1, 0.72), post: clampBottom(-0.4)},
  heart: {
    r: (t: number) => {
      const a = t + Math.PI / 2;
      const s = Math.sin(a);
      return (1 - Math.cos(a) * 0.9) * (0.62 + 0.38 * Math.abs(s) ** 0.6) * 0.62;
    },
  },
  clamShell: {r: mul(superellipse(2.2), lobes(5, 0.07)), post: clampBottom(-0.1)},
};

/** Every name in the library. */
export type ShapeName = keyof typeof SHAPES;
/* Widened to `ShapeDef` after the literal is written, so the names stay a closed union while every
   entry reads as one shape (some have `post`, most do not). */
export const MATERIAL_SHAPES: Record<ShapeName, ShapeDef> = SHAPES;

export const SHAPE_NAMES = Object.keys(MATERIAL_SHAPES) as ShapeName[];

/* ---------- sampling and path building ---------- */

/** Sample a named shape to `N` normalised points, centred on 0 and scaled to fit ±1. */
export function shapePoints(name: string): Pt[] {
  /* `name` stays `string` in the public signature — callers pass names from props and data — and an
     unknown one falls back to the circle, as it always did. */
  const shape = (MATERIAL_SHAPES as Record<string, ShapeDef | undefined>)[name] || MATERIAL_SHAPES.circle;
  let pts: Pt[] = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * TAU;
    const r = shape.r(t);
    pts.push([Math.cos(t) * r, Math.sin(t) * r]);
  }
  if (shape.post) pts = shape.post(pts);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const scale = 2 / Math.max(maxX - minX, maxY - minY);
  return pts.map(([x, y]): Pt => [(x - cx) * scale, (y - cy) * scale]);
}

/** Linear interpolation between two point sets — this is the morph. */
export function lerpPoints(a: Pt[], b: Pt[], t: number): Pt[] {
  return a.map(([ax, ay], i): Pt => {
    /* Every shape is sampled to the same count, so `b` has a point for each of `a`'s. A short `b` used to
       throw a TypeError here; the point now stays where it is instead. */
    const [bx, by] = b[i] ?? [ax, ay];
    return [ax + (bx - ax) * t, ay + (by - ay) * t];
  });
}

/** Closed cubic path through the points (Catmull-Rom converted to beziers). */
export function pointsToPath(pts: Pt[], size = 100) {
  const h = size / 2;
  const p = pts.map(([x, y]): Pt => [h + x * h, h + y * h]);
  const n = p.length;
  const at = (i: number): Pt => {
    const q = p[((i % n) + n) % n];
    /* An empty point list used to fail on `undefined[0]`; it still throws, now with a message. */
    if (!q) throw new RangeError('pointsToPath needs at least one point');
    return q;
  };
  let d = `M${at(0)[0].toFixed(2)},${at(0)[1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
}

/** One-shot: named shape → SVG path string at `size`. */
export function shapePath(name: string, size = 100) {
  return pointsToPath(shapePoints(name), size);
}

/* ---------- components ---------- */

export interface MaterialShapeProps {
  /** Shape name from MATERIAL_SHAPES — 'circle' | 'cookie4' | 'clover8' | 'burst' | 'heart' | … */
  name?: string;
  size?: number;
  color?: string;
  /** Content to clip to the shape. Web only — see the note on the component. */
  children?: React.ReactNode;
  /** Pass only when the shape carries meaning; omitted, it is hidden from assistive tech. */
  accessibilityLabel?: string;
  style?: object;
}

let warnedMask = false;

/** A single shape from the library, drawn as SVG. */
export function MaterialShape({name = 'circle', size = 96, color, children, accessibilityLabel, style}: MaterialShapeProps) {
  const {colors} = useTheme();
  const d = React.useMemo(() => shapePath(name, size), [name, size]);
  const fill = color || colors.primary;
  /* Same rule as Icon: a decorative shape is hidden, a meaningful one is a labelled image. */
  const a11y = accessibilityLabel
    ? {accessibilityRole: 'image' as const, accessibilityLabel}
    : {'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' as const};

  if (children) {
    if (Platform.OS === 'web') {
      /* `fill` becomes the background, not an SVG paint: the child content is what gets clipped, so
         there is no <Path> to fill. Dropping it here would make `color` a silently ignored prop. */
      return (
        <View {...a11y} style={[{width: size, height: size, overflow: 'hidden', backgroundColor: fill, clipPath: `path('${d}')`}, style]}>
          {children}
        </View>
      );
    }
    /* Loud rather than silently rectangular: react-native-svg clips SVG content, not RN views. */
    if (!warnedMask) {
      warnedMask = true;
      console.warn(
        '[MaterialShape] Clipping children to a shape needs @react-native-masked-view/masked-view on ' +
        'React Native — react-native-svg can clip SVG content but not RN views. Rendering unclipped. ' +
        'See MaterialShape.prompt.md for the mask recipe.'
      );
    }
    return <View {...a11y} style={[{width: size, height: size, backgroundColor: fill}, style]}>{children}</View>;
  }

  return (
    <View {...a11y} style={[{width: size, height: size}, style]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Path d={d} fill={fill} />
      </Svg>
    </View>
  );
}

export interface ShapeMorphProps {
  from?: string;
  to?: string;
  /** 0–1. Pass it to drive the morph yourself; omit it and `trigger` animates it. */
  progress?: number;
  /** 'press' and 'loop' work on device; 'hover' only under react-native-web. */
  trigger?: 'press' | 'loop' | 'hover';
  size?: number;
  color?: string;
  duration?: number;
  style?: object;
}

/**
 * Morph between two named shapes.
 *
 * The morph regenerates a path string per frame, so it runs on the JS thread — `Animated` cannot help
 * here, because what is animating is geometry, not a style value the native driver can interpolate.
 * That is fine for one or two shapes on a screen and wrong for a list of them.
 */
export function ShapeMorph({
  from = 'circle', to = 'cookie4', progress, trigger = 'press',
  size = 96, color, duration = 400, style,
}: ShapeMorphProps) {
  const {colors} = useTheme();
  const reduced = useReducedMotion();
  const [t, setT] = React.useState(0);
  const tRef = React.useRef(0);
  const raf = React.useRef(0);
  const a = React.useMemo(() => shapePoints(from), [from]);
  const b = React.useMemo(() => shapePoints(to), [to]);
  const controlled = typeof progress === 'number';

  const animateTo = React.useCallback((target: number) => {
    cancelAnimationFrame(raf.current);
    /* Reduced motion: land on the target shape at once, no overshoot. */
    if (reduced) { tRef.current = target; setT(target); return; }
    const start = Date.now();
    const from0 = tRef.current;
    const step = () => {
      const k = Math.min(1, (Date.now() - start) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      const over = k < 1 ? Math.sin(k * Math.PI) * 0.06 * (target > from0 ? 1 : -1) : 0;
      const next = from0 + (target - from0) * e + over;
      tRef.current = next;
      setT(next);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else { tRef.current = target; setT(target); }
    };
    raf.current = requestAnimationFrame(step);
  }, [duration, reduced]);

  React.useEffect(() => () => cancelAnimationFrame(raf.current), []);
  React.useEffect(() => {
    if (controlled || trigger !== 'loop' || reduced) return undefined;
    let dir = 1;
    const id = setInterval(() => { animateTo(dir > 0 ? 1 : 0); dir *= -1; }, duration + 500);
    return () => clearInterval(id);
  }, [controlled, trigger, duration, animateTo, reduced]);

  const handlers = controlled || trigger === 'loop'
    ? {}
    : trigger === 'hover'
    ? {onPointerEnter: () => animateTo(1), onPointerLeave: () => animateTo(0)}
    /* Press uses RN's touch props, which exist on both runtimes — the DOM `onPointerDown`/`onPointerUp`
       pair that used to sit alongside them is not an RN prop and was dead weight on device. Hover has
       no RN equivalent at all, so `trigger="hover"` is a web-only affordance by nature. */
    : {onTouchStart: () => animateTo(1), onTouchEnd: () => animateTo(0), onTouchCancel: () => animateTo(0)};

  const value = controlled ? progress : t;
  const d = pointsToPath(lerpPoints(a, b, Math.max(-0.1, Math.min(1.1, value))), size);

  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={[{width: size, height: size}, style]} {...handlers}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Path d={d} fill={color || colors.primary} />
      </Svg>
    </View>
  );
}
