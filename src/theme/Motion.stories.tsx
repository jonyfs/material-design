import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {Button} from '../components/buttons/Button';
import {Animated, Platform, Text, useReducedMotion, View} from '../rn';
import {Line, Path, Svg} from '../svg';
import {useTheme} from './ThemeContext';
import {FoundationPage, FoundationSection, TokenCaption} from '../foundations/FoundationLayout';
import {isolate, settleTime, springCurve, tokenLabel} from '../foundations/foundations.js';
import {easings} from './easing.js';
import {toRNSpring} from './spring.js';
import tokens from './tokens.js';

type SpringToken = {damping: number; stiffness: number; mass: number};

const PLOT = {width: 240, height: 96};
const MARKER = 24;

/** Position against time. The vertical scale is shared by every plot, so overshoot can be compared between springs. */
function SpringPlot({name, token, duration, top}: {name: string; token: SpringToken; duration: number; top: number}) {
  const {colors, typescale} = useTheme();
  const settle = settleTime(token);
  const curve = springCurve(token, duration);
  const peak = Math.max(...curve.map((p) => p.value));
  // 2px at each edge, so the 2px stroke is never cut in half.
  const y = (value: number) => PLOT.height - 2 - (value / top) * (PLOT.height - 4);
  const d = curve.map((p, i) => `${i ? 'L' : 'M'}${((p.ms / duration) * PLOT.width).toFixed(2)} ${y(p.value).toFixed(2)}`).join('');
  const overshoot = Math.round((peak - 1) * 1000) / 10;
  const summary = `${overshoot > 0 ? `overshoots by ${overshoot}%` : 'no overshoot'}, settles in ${settle} ms`;
  const axis = [typescale.labelSmall, {color: colors.onSurfaceVariant}];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${tokenLabel(name)} curve: ${summary}`}>
      <Svg width={PLOT.width} height={PLOT.height} viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}>
        <Line x1={0} x2={PLOT.width} y1={y(1)} y2={y(1)} stroke={colors.outline} strokeWidth={1} strokeDasharray="4 4" />
        <Path d={d} fill="none" stroke={colors.primary} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
      <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
        <Text style={axis}>0 ms</Text>
        <Text style={axis}>{duration} ms</Text>
      </View>
      <Text style={[typescale.bodySmall, {color: colors.onSurface, marginTop: 4}]}>{summary.charAt(0).toUpperCase() + summary.slice(1)}</Text>
    </View>
  );
}

function SpringCard({name, token, duration, top}: {name: string; token: SpringToken; duration: number; top: number}) {
  const {colors, shape} = useTheme();
  const reduced = useReducedMotion();
  const progress = React.useRef(new Animated.Value(1)).current;
  // Effects springs drive color and opacity; spatial ones drive position. Reduced motion keeps only the fade.
  const fades = reduced || /Effects$/.test(name);
  const replay = () => {
    progress.stopAnimation();
    progress.setValue(0);
    Animated.spring(progress, {toValue: 1, ...toRNSpring(token), useNativeDriver: Platform.OS !== 'web'}).start();
  };
  React.useEffect(() => () => progress.stopAnimation(), [progress]);
  // Room for the marker to pass its target: the track ends where the highest overshoot does.
  const travel = (PLOT.width - MARKER) / top;
  const marker = fades
    ? {opacity: progress, transform: [{translateX: travel}]}
    : {opacity: 1, transform: [{translateX: progress.interpolate({inputRange: [0, 1], outputRange: [0, travel]})}]};
  return (
    <View style={{width: 272, padding: 15, gap: 12, borderRadius: shape.medium, borderWidth: 1, borderColor: colors.outlineVariant}}>
      <TokenCaption name={name}>
        Damping ratio {isolate(token.damping)}{'\n'}
        Stiffness {isolate(token.stiffness)}, mass {isolate(token.mass)}
      </TokenCaption>
      {/* Time runs left to right in every chart of this library, also in a right-to-left page. */}
      <View style={{direction: 'ltr', gap: 12}}>
        <SpringPlot name={name} token={token} duration={duration} top={top} />
        <View aria-hidden style={{width: PLOT.width, height: MARKER, borderRadius: MARKER / 2, backgroundColor: colors.surfaceContainerHighest}}>
          <Animated.View testID={name} style={[{width: MARKER, height: MARKER, borderRadius: MARKER / 2, backgroundColor: colors.primary}, marker]} />
        </View>
      </View>
      <View style={{alignItems: 'flex-start'}}>
        <Button variant="tonal" size="s" onPress={replay} accessibilityLabel={`Replay ${tokenLabel(name).toLowerCase()}`}>Replay</Button>
      </View>
    </View>
  );
}

/** One bezier of `easing.js`: time runs across, progress goes up, and the dashed line is the target. */
function EasingCard({name, points}: {name: string; points: readonly [number, number, number, number]}) {
  const {colors, shape} = useTheme();
  const [x1, y1, x2, y2] = points;
  const x = (t: number) => t * PLOT.width;
  const y = (v: number) => PLOT.height - 2 - v * (PLOT.height - 4);
  const d = `M0 ${y(0)}C${x(x1)} ${y(y1)} ${x(x2)} ${y(y2)} ${PLOT.width} ${y(1)}`;
  return (
    <View style={{width: 272, padding: 15, gap: 12, borderRadius: shape.medium, borderWidth: 1, borderColor: colors.outlineVariant}}>
      <TokenCaption name={name}>cubic-bezier({isolate(points.join(', '))})</TokenCaption>
      <View accessible accessibilityRole="image" accessibilityLabel={`${tokenLabel(name)} easing curve: cubic bezier ${points.join(', ')}`} style={{direction: 'ltr'}}>
        <Svg width={PLOT.width} height={PLOT.height} viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}>
          <Line x1={0} x2={PLOT.width} y1={y(1)} y2={y(1)} stroke={colors.outline} strokeWidth={1} strokeDasharray="4 4" />
          <Path d={d} fill="none" stroke={colors.primary} strokeWidth={2} />
        </Svg>
      </View>
    </View>
  );
}

function MotionPage() {
  const {motion} = useTheme();
  const reduced = useReducedMotion();
  const springs = Object.entries(motion.spring) as [string, SpringToken][];
  const curves = springs.map(([, token]) => settleTime(token));
  // One time axis and one height for all plots, from the slowest spring and the highest overshoot.
  const duration = Math.ceil(Math.max(...curves) / 100) * 100;
  const top = Math.max(...springs.flatMap(([, token]) => springCurve(token, duration).map((p) => p.value)));
  const schemes = [...new Set(springs.map(([name]) => tokenLabel(name).split(' ')[0]))];
  return (
    <FoundationPage intro={`Spring tokens, plotted as position over time, and the easing curves below them. The dashed line is the target, and a spring has settled when it stays within 1% of it. Spatial springs move things; effects springs fade or recolor them. ${reduced
      ? 'Reduced motion is on: Replay fades the marker in at its target instead of moving it.'
      : 'Replay moves the marker with a spatial spring and fades it with an effects spring.'}`}>
      {schemes.map((scheme) => (
        <FoundationSection key={scheme} title={scheme}>
          {springs.filter(([name]) => tokenLabel(name).startsWith(`${scheme} `)).map(([name, token]) => (
            <SpringCard key={name} name={name} token={token} duration={duration} top={top} />
          ))}
        </FoundationSection>
      ))}
      <FoundationSection title="Easing" note="Bezier curves for Animated.timing, from easing.js: progress over time. Something that arrives decelerates, something that leaves accelerates.">
        {Object.entries(easings).map(([name, points]) => <EasingCard key={name} name={name} points={points} />)}
      </FoundationSection>
    </FoundationPage>
  );
}

const meta = {
  title: 'Theme/Motion',
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}, controls: {disable: true}},
  render: () => <MotionPage />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type PlayContext = Parameters<NonNullable<Story['play']>>[0];

/**
 * Presses Replay with the spring held at its first frame, and returns how far the marker was put back, how
 * opaque it is there, and the config handed to `Animated.spring`. The spring is held because react-native-web
 * swaps `Animated` for a mock that jumps to the end under Vitest (see src/testing/motionProbe.ts). A second
 * press then runs the real spring, so the story is left at rest.
 */
async function firstFrame({canvas, userEvent}: PlayContext, name: string) {
  const marker = canvas.getByTestId(name);
  const rest = marker.getBoundingClientRect().left;
  const animated = Animated as unknown as {spring: unknown};
  const original = animated.spring;
  const configs: Record<string, unknown>[] = [];
  const press = () => userEvent.click(canvas.getByRole('button', {name: `Replay ${tokenLabel(name).toLowerCase()}`}));
  animated.spring = (_value: unknown, config: Record<string, unknown>) => {
    configs.push(config);
    return {start: () => {}, stop: () => {}};
  };
  let frame;
  try {
    await press();
    await waitFor(() => expect(configs).toHaveLength(1));
    frame = {moved: rest - marker.getBoundingClientRect().left, opacity: Number(getComputedStyle(marker).opacity), config: configs[0]};
  } finally {
    animated.spring = original;
  }
  await press();
  await waitFor(() => {
    expect(marker.getBoundingClientRect().left).toBeCloseTo(rest, 0);
    expect(Number(getComputedStyle(marker).opacity)).toBeCloseTo(1, 1);
  }, {timeout: 3000});
  return frame;
}

export const Default: Story = {};
/** Every curve in `easing.js` is drawn and named, with the four numbers of its bezier. */
export const EasingCurves: Story = {
  tags: ['!autodocs'],
  play: async ({canvas}) => {
    await expect(canvas.getByRole('heading', {name: 'Easing'})).toBeVisible();
    for (const [name, [x1, y1, x2, y2]] of Object.entries(easings)) {
      await expect(canvas.getByRole('img', {name: `${tokenLabel(name)} easing curve: cubic bezier ${x1}, ${y1}, ${x2}, ${y2}`})).toBeVisible();
    }
  },
};
export const Replay: Story = {
  tags: ['!autodocs'],
  play: async (context) => {
    const spatial = await firstFrame(context, 'expressiveSlowSpatial');
    await expect(spatial.moved).toBeGreaterThan(100);
    await expect(spatial.opacity).toBe(1);
    // The coefficient React Native reads, not the token's ratio.
    await expect(spatial.config).toMatchObject({toValue: 1, ...toRNSpring(tokens.motion.spring.expressiveSlowSpatial)});
    const effects = await firstFrame(context, 'expressiveSlowEffects');
    await expect(effects.moved).toBe(0);
    await expect(effects.opacity).toBe(0);
  },
};
export const ReducedMotion: Story = {
  tags: ['!autodocs'],
  globals: {motion: 'reduced'},
  play: async (context) => {
    const spatial = await firstFrame(context, 'expressiveSlowSpatial');
    await expect(spatial.moved).toBe(0);
    await expect(spatial.opacity).toBe(0);
    await expect(context.canvas.getByText(/Reduced motion is on/)).toBeVisible();
  },
};
export const Dark: Story = {tags: ['!autodocs'], globals: {mode: 'dark'}};
/** WCAG 1.4.10: no sideways scrolling at 320px. The first check fails when the viewport was not applied. */
export const NarrowRightToLeft: Story = {
  tags: ['!autodocs'],
  globals: {viewport: {value: 'phoneSmall'}, direction: 'rtl'},
  play: async () => {
    await expect(window.innerWidth).toBe(320);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  },
};
