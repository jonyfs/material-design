/**
 * The SVG seam — the drawing-library counterpart to rn.jsx.
 *
 * Three components in this library draw paths that CSS and RN layout cannot express: MaterialShape
 * (scallops, clovers, bursts), LinearWavyProgress (a sine wave), and LoadingIndicator (morphing
 * polygons). On the web these are `<svg>`. React Native cannot draw a path without a library, so per
 * the port's decision these three — and only these three — take a dependency: `react-native-svg`.
 *
 * The seam isolates that dependency. Components import Svg/Path/etc from HERE. In an app, replace
 * this file with one line:
 *
 *     export {default as Svg, Path, Circle, Line, G, Defs, LinearGradient, Stop, ClipPath, Rect} from 'react-native-svg';
 *
 * In the browser preview there is no react-native-svg and no bundler to resolve it, so the seam
 * falls back to real DOM SVG elements — the geometry is identical (both take the same `d` path
 * string), so a shape that looks right here looks right on device.
 *
 * This is the boundary the readme calls out: the core library is dependency-free and runs on Expo and
 * bare RN alike; these three drawing components are the opt-in layer a consumer adds react-native-svg
 * for. Nothing else imports this seam.
 */

import React from 'react';

const runtime = (typeof globalThis !== 'undefined' && globalThis.ReactNativeSvg) || null;

const el = (tag) => React.forwardRef(function SvgEl(props, ref) {
  // react-native-svg and DOM SVG share attribute names (d, fill, stroke, cx, cy, r, transform…),
  // so props pass straight through. camelCase RN style prop is dropped for DOM.
  const {style, ...rest} = props;
  return React.createElement(tag, {ref, ...rest});
});

const SvgRoot = runtime?.default || runtime?.Svg || React.forwardRef(function Svg({width, height, viewBox, children, style, ...rest}, ref) {
  return React.createElement('svg', {
    ref, width, height, viewBox,
    xmlns: 'http://www.w3.org/2000/svg',
    style: style && !Array.isArray(style) ? style : undefined,
    ...rest,
  }, children);
});

export const Svg = SvgRoot;
export const Path = runtime?.Path || el('path');
export const Circle = runtime?.Circle || el('circle');
export const Line = runtime?.Line || el('line');
export const Rect = runtime?.Rect || el('rect');
export const G = runtime?.G || el('g');
export const Defs = runtime?.Defs || el('defs');
export const LinearGradient = runtime?.LinearGradient || el('linearGradient');
export const Stop = runtime?.Stop || el('stop');
export const ClipPath = runtime?.ClipPath || el('clipPath');

/** True when the DOM SVG fallback is in use rather than react-native-svg. */
export const isPreviewSvg = !runtime;

export default Svg;
