import React from 'react';
import {expect, waitFor, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {TopAppBar} from './TopAppBar';
import {Button} from '../buttons/Button';
import {Animated} from '../../rn';
import {holdSprings} from '../../testing/holdSprings';
import {narrow, narrowRtl} from './storyFrames';

const leading = <IconButton accessibilityLabel="Back" icon={<Icon name="arrow_back" />} onPress={() => {}} />;
const trailing = (
  <>
    <IconButton accessibilityLabel="Search" icon={<Icon name="search" />} onPress={() => {}} />
    <IconButton accessibilityLabel="More" icon={<Icon name="more_vert" />} onPress={() => {}} />
  </>
);

const meta = {
  title: 'Navigation/TopAppBar',
  tags: ['autodocs'],
  component: TopAppBar,
  args: {variant: 'small', title: 'Inbox', leading, trailing, scrolled: false},
  argTypes: {
    variant: {control: 'select', options: ['small', 'center', 'medium', 'large']},
    title: {control: 'text'},
    scrolled: {control: 'boolean'},
    titleLevel: {control: 'select', options: [undefined, 1, 2, 3, 4, 5, 6]},
  },
} satisfies Meta<typeof TopAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** One leading and two trailing icons: the title is centred on the bar, not between the unequal slots. */
const expectTitleCentred = async (canvasElement: HTMLElement) => {
  const title = await waitFor(() => {
    const h = canvasElement.querySelector<HTMLElement>('[role="heading"]');
    if (!h) throw new Error('no title');
    return h;
  });
  // The slots settle after one layout pass, so the check waits for it.
  await waitFor(() => {
    const bar = title.parentElement!.parentElement!.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(title);
    const text = range.getBoundingClientRect();
    expect(Math.abs((text.left + text.width / 2) - (bar.left + bar.width / 2))).toBeLessThanOrEqual(1);
  });
};
export const CenterAligned: Story = {
  args: {variant: 'center'},
  play: async ({canvasElement}) => expectTitleCentred(canvasElement),
};
/** Right-to-left: the slots swap sides, the title stays centred on the bar and the trailing icons hug the outer (left) edge. */
export const CenterAlignedRtl: Story = {
  args: {variant: 'center'},
  decorators: [narrowRtl],
  play: async ({canvasElement}) => {
    await expectTitleCentred(canvasElement);
    const bar = canvasElement.querySelector<HTMLElement>('[role="heading"]')!.parentElement!.getBoundingClientRect();
    const more = canvasElement.querySelector<HTMLElement>('[aria-label="More"]')!.getBoundingClientRect();
    expect(more.left - bar.left).toBeLessThanOrEqual(1);
  },
};
/** The bar mounts as `small` and becomes `center` afterwards (a caller switching variants): the title still centres
 *  on the bar, because the slots are measured from the first render, not only once the variant is `center`. */
export const CenterAfterVariantSwitch: Story = {
  argTypes: {variant: {control: false}},
  render: function Render(args) {
    const [variant, setVariant] = React.useState<'small' | 'center'>('small');
    React.useEffect(() => {
      const t = setTimeout(() => setVariant('center'), 50);
      return () => clearTimeout(t);
    }, []);
    return <TopAppBar {...args} variant={variant} />;
  },
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="heading"]')).not.toBeNull());
    await new Promise((r) => setTimeout(r, 100));
    await expectTitleCentred(canvasElement);
  },
};
export const Medium: Story = {args: {variant: 'medium'}};
export const Large: Story = {args: {variant: 'large'}};
export const Scrolled: Story = {args: {scrolled: true}};
/** `null`, not `undefined`, empties the slots: an explicit null overrides the meta default unambiguously. */
export const TitleOnly: Story = {args: {leading: null, trailing: null}};

const longTitle = 'Quarterly planning notes for the whole product team';
/** A title longer than the bar: small and centered bars truncate on one line, medium and large wrap to two and the bar grows. */
export const LongTitleSmall: Story = {args: {title: longTitle}, decorators: [narrow]};
export const LongTitleCenter: Story = {args: {title: longTitle, variant: 'center'}, decorators: [narrow]};
export const LongTitleMedium: Story = {args: {title: longTitle, variant: 'medium'}, decorators: [narrow]};
export const LongTitleLargeRtl: Story = {args: {title: longTitle, variant: 'large'}, decorators: [narrowRtl]};

function ScrollToggle(args: React.ComponentProps<typeof TopAppBar>) {
  const [scrolled, setScrolled] = React.useState(!!args.scrolled);
  React.useEffect(() => setScrolled(!!args.scrolled), [args.scrolled]);
  return <><TopAppBar {...args} scrolled={scrolled} /><Button onPress={() => setScrolled((s) => !s)}>Scroll</Button></>;
}
const tintPlay: Story['play'] = async ({canvasElement}) => {
  const canvas = within(canvasElement);
  const bar = (await canvas.findByRole('heading')).parentElement!.parentElement!;
  const bg = () => getComputedStyle(bar).backgroundColor;
  const probe = holdSprings(Animated, 0.5);
  try {
    const rest = bg();
    (await canvas.findByRole('button', {name: 'Scroll'})).click();
    await waitFor(() => expect(probe.configs).toHaveLength(1));
    const half = bg();
    probe.release();
    await waitFor(() => expect(bg()).not.toBe(half));
    await expect(new Set([rest, half, bg()]).size, 'rest, half way and scrolled are three colours').toBe(3);
  } finally {
    probe.restore();
  }
};
/** The scrolled tint is a colour change over time (`standardDefaultEffects`), not a flip. */
export const ScrolledTintFades: Story = {render: (args) => <ScrollToggle {...args} />, play: tintPlay};
/** Colour travels no distance, so reduced motion keeps the fade. */
export const ScrolledTintFadesReduced: Story = {...ScrolledTintFades, globals: {motion: 'reduced'}};

/** Web: without `titleLevel` the title stays an `h1`. */
export const TitleLevelDefault: Story = {
  play: async ({canvas}) => {
    const title = await canvas.findByRole('heading', {name: 'Inbox'});
    await expect(title.tagName).toBe('H1');
    await expect(title).not.toHaveAttribute('aria-level');
  },
};
const expectLevel2: Story['play'] = async ({canvas}) => {
  const title = await canvas.findByRole('heading', {name: 'Inbox', level: 2});
  await expect(title.tagName).toBe('H2');
};
/** A screen with its own page heading lowers the bar's title (#538). */
export const TitleLevel: Story = {args: {titleLevel: 2}, play: expectLevel2};
export const TitleLevelStacked: Story = {args: {titleLevel: 2, variant: 'large'}, play: expectLevel2};
