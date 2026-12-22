import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {Animated, View, Text, ScrollView} from '../../rn';
import {Button} from '../buttons/Button';
import {holdSprings} from '../../testing/holdSprings';
import {wait} from '../../testing/motionProbe';
import {webProps} from '../../webStyle';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {FlexibleTopAppBar} from './FlexibleTopAppBar';
import {narrow, narrowRtl} from './storyFrames';

const leading = <IconButton size={48} accessibilityLabel="Back" icon={<Icon name="arrow_back" />} onPress={() => {}} />;
const trailing = <IconButton size={48} accessibilityLabel="Search" icon={<Icon name="search" />} onPress={() => {}} />;

const meta = {
  title: 'Navigation/FlexibleTopAppBar',
  tags: ['autodocs'],
  component: FlexibleTopAppBar,
  args: {variant: 'large', title: 'Inbox', scrollOffset: 0, leading, trailing},
  argTypes: {
    variant: {control: 'select', options: ['medium', 'large']},
    title: {control: 'text'},
    scrollOffset: {control: {type: 'range', min: 0, max: 120, step: 1}},
  },
} satisfies Meta<typeof FlexibleTopAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Medium: Story = {args: {variant: 'medium'}};
export const HalfCollapsed: Story = {args: {scrollOffset: 44}};
export const Collapsed: Story = {args: {scrollOffset: 120}};

const longTitle = 'Quarterly planning notes for the whole product team';
export const LongTitleNarrow: Story = {args: {title: longTitle}, decorators: [narrow]};
export const LongTitleNarrowRtl: Story = {args: {title: longTitle}, decorators: [narrowRtl]};

/** A ScrollView whose `onScroll` sets state: simple, but the bar renders on every scroll frame. See `CollapsesOnAnimatedScroll`. The offset control is ignored here because the scroll position owns it. */
function Scrolling(args: React.ComponentProps<typeof FlexibleTopAppBar>) {
  const {colors, typescale} = useTheme();
  const [offset, setOffset] = React.useState(0);
  return (
    <View style={{height: 480, backgroundColor: colors.surface}}>
      <FlexibleTopAppBar {...args} scrollOffset={offset} />
      <ScrollView
        {...webProps({tabIndex: 0, role: 'region', 'aria-label': 'Messages'})}
        scrollEventThrottle={16}
        onScroll={(e) => setOffset(e.nativeEvent.contentOffset.y)}>
        {Array.from({length: 24}, (_, i) => (
          <Text key={i} style={[typescale.bodyLarge, {color: colors.onSurface, padding: 16}]}>{`Message ${i + 1}`}</Text>
        ))}
      </ScrollView>
    </View>
  );
}
export const CollapsesOnScroll: Story = {render: (args) => <Scrolling {...args} />};

let renders = 0;
/** Counts renders of the bar itself: in this tree only the bar reads the theme's `motion`. A Profiler cannot tell, since on the web an `Animated.View` commits for each new value. */
function CountRenders({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const counting = React.useMemo(() => Object.defineProperty({...theme}, 'motion', {get: () => { renders += 1; return theme.motion; }}), [theme]);
  return <ThemeContext.Provider value={counting}>{children}</ThemeContext.Provider>;
}
/** `Animated.event` writes the offset straight into the value, so scrolling does not render the bar except where a title or the tint changes over. */
function AnimatedScrolling(args: React.ComponentProps<typeof FlexibleTopAppBar>) {
  const {colors, typescale} = useTheme();
  const y = React.useRef(new Animated.Value(0)).current;
  const onScroll = React.useMemo(() => Animated.event([{nativeEvent: {contentOffset: {y}}}], {useNativeDriver: false}), [y]);
  return (
    <View style={{height: 480, backgroundColor: colors.surface}}>
      <CountRenders><FlexibleTopAppBar {...args} leading={null} trailing={null} scrollOffset={y} /></CountRenders>
      <ScrollView {...webProps({tabIndex: 0, role: 'region', 'aria-label': 'Messages'})} scrollEventThrottle={16} onScroll={onScroll}>
        {Array.from({length: 24}, (_, i) => (
          <Text key={i} style={[typescale.bodyLarge, {color: colors.onSurface, padding: 16}]}>{`Message ${i + 1}`}</Text>
        ))}
      </ScrollView>
    </View>
  );
}
/** The heading assistive technology reads: exactly one. */
const exposedHeading = (root: HTMLElement) => within(root).getByRole('heading');
export const CollapsesOnAnimatedScroll: Story = {
  argTypes: {scrollOffset: {control: false}},
  render: (args) => <AnimatedScrolling {...args} />,
  play: async ({canvasElement, step}) => {
    const region = await within(canvasElement).findByRole('region', {name: 'Messages'});
    const bar = region.previousElementSibling as HTMLElement;
    const height = () => bar.getBoundingClientRect().height;
    await expect(height()).toBe(152);
    const big = exposedHeading(canvasElement);
    const start = renders;
    await expect(start).toBeGreaterThan(0);
    await step('before the midpoint the height follows the scroll and the bar does not render', async () => {
      for (const top of [10, 20, 30]) {
        region.scrollTop = top;
        await waitFor(() => expect(height()).toBe(152 - top));
      }
      await expect(renders).toBe(start);
      await expect(exposedHeading(canvasElement)).toBe(big);
    });
    await step('past the midpoint the small title takes over', async () => {
      region.scrollTop = 60;
      await waitFor(() => expect(height()).toBe(92));
      await waitFor(() => expect(exposedHeading(canvasElement)).not.toBe(big));
      await expect(renders).toBeGreaterThan(start);
    });
    await step('and after it the bar follows the scroll without rendering again', async () => {
      await wait(100); // React may render the bar once more for the one stage change and discard it, with no commit: count after that
      const settled = renders;
      for (const top of [66, 74, 82]) {
        region.scrollTop = top;
        await waitFor(() => expect(height()).toBe(152 - top));
      }
      await wait(100);
      await expect(renders).toBe(settled);
    });
    await step('at the end the bar is 64dp and stays there', async () => {
      region.scrollTop = 300;
      await waitFor(() => expect(height()).toBe(64));
    });
  },
};
/** A value that already holds an offset when the bar mounts: the bar mounts collapsed. */
export const AnimatedOffsetAtMount: Story = {
  argTypes: {scrollOffset: {control: false}},
  render: function Render(args) {
    const y = React.useRef(new Animated.Value(300)).current;
    return <View testID="stage"><FlexibleTopAppBar {...args} scrollOffset={y} /></View>;
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const bar = (await canvas.findByTestId('stage')).firstElementChild as HTMLElement;
    await expect(bar.getBoundingClientRect().height).toBe(64);
    await expect(getComputedStyle(exposedHeading(canvasElement)).fontSize).toBe('22px');
  },
};

function Jump(args: React.ComponentProps<typeof FlexibleTopAppBar>) {
  const [offset, setOffset] = React.useState(0);
  return <View testID="stage"><FlexibleTopAppBar {...args} scrollOffset={offset} /><Button onPress={() => setOffset(120)}>Collapse</Button></View>;
}
/** Fully collapsed, the bar fades to `surfaceContainer` as TopAppBar does, instead of flipping. */
export const CollapsedTintFades: Story = {
  argTypes: {scrollOffset: {control: false}},
  render: (args) => <Jump {...args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const bar = (await canvas.findByTestId('stage')).firstElementChild as HTMLElement;
    const bg = () => getComputedStyle(bar).backgroundColor;
    const probe = holdSprings(Animated, 0.5);
    try {
      const rest = bg();
      canvas.getByRole('button', {name: 'Collapse'}).click();
      await waitFor(() => expect(probe.configs).toHaveLength(1));
      const half = bg();
      probe.release();
      await waitFor(() => expect(bg()).not.toBe(half));
      await expect(new Set([rest, half, bg()]).size, 'rest, half way and collapsed are three colours').toBe(3);
    } finally {
      probe.restore();
    }
  },
};
