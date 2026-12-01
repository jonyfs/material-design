import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {RangeSlider} from './RangeSlider';
import {expect, userEvent, within} from 'storybook/test';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';

const meta = {
  title: 'Forms/RangeSlider',
  tags: ['autodocs'],
  component: RangeSlider,
  args: {value: [20, 80], min: 0, max: 100, step: 1, minGap: 0},
  argTypes: {
    min: {control: 'number'},
    max: {control: 'number'},
    step: {control: 'number'},
    minGap: {control: 'number'},
  },
  render: (args) => {
    const [v, setV] = React.useState<[number, number]>(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <RangeSlider {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof RangeSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stepped: Story = {args: {step: 10, value: [30, 70]}};
export const MinimumGap: Story = {args: {minGap: 20, value: [40, 60]}};
export const PriceRange: Story = {
  args: {min: 0, max: 500, step: 5, value: [100, 300], format: (n: number) => '$' + n, labels: ['Min price', 'Max price']},
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The 20dp thumbs are dragged through the 44dp track, so the track is the target (measured on it): it reaches 48dp tall; the vertical reach is capped at 2dp each side, which holds it at 48dp at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findAllByRole('slider'))[0].parentElement, {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findAllByRole('slider'))[0].parentElement, {height: 48, width: 48});
  },
};

/** Web: each thumb is a slider with aria-valuemin, aria-valuemax and aria-valuenow. */
export const AriaSlider: Story = {
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expect(s).toHaveLength(2);
    await expect(s[0]).toHaveAttribute('aria-valuemin', '0');
    await expect(s[0]).toHaveAttribute('aria-valuemax', '80');
    await expect(s[0]).toHaveAttribute('aria-valuenow', '20');
    await expect(s[1]).toHaveAttribute('aria-valuemin', '20');
    await expect(s[1]).toHaveAttribute('aria-valuemax', '100');
    await expect(s[1]).toHaveAttribute('aria-valuenow', '80');
  },
};
/** Web: with a minimum gap each thumb's range stops at the other thumb plus the gap, so the exposed bounds are reachable values. */
export const AriaBoundsWithGap: Story = {
  args: {minGap: 20, value: [40, 60]},
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expect(s[0]).toHaveAttribute('aria-valuemin', '0');
    await expect(s[0]).toHaveAttribute('aria-valuemax', '40');
    await expect(s[1]).toHaveAttribute('aria-valuemin', '60');
    await expect(s[1]).toHaveAttribute('aria-valuemax', '100');
  },
};
/** Web: a disabled range slider says so and is out of the tab order. */
export const AriaDisabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expect(s[0]).toHaveAttribute('aria-disabled', 'true');
    await expect(s[0]).toHaveAttribute('tabindex', '-1');
  },
};

const rtlRangePlay: Story['play'] = async ({canvasElement}) => {
  const thumbs = await within(canvasElement).findAllByRole('slider');
  const first = thumbs[0] as HTMLElement;
  first.focus();
  const x0 = first.getBoundingClientRect().left;
  /* Mirrored track: ArrowLeft raises the value, and the thumb moves left. */
  await userEvent.keyboard('{ArrowLeft}');
  await expect(first).toHaveAttribute('aria-valuenow', '21');
  await expect(first.getBoundingClientRect().left).toBeLessThan(x0);
  await userEvent.keyboard('{ArrowRight}');
  await expect(first).toHaveAttribute('aria-valuenow', '20');
};
/** `dir="rtl"` without the React Native flag: the arrows follow the mirrored track. */
export const KeyboardRtlDirOnly: Story = {decorators: [rtlDirOnly], play: rtlRangePlay};
/** `dir="rtl"` with the flag on: same behaviour. */
export const KeyboardRtlDirAndFlag: Story = {decorators: [rtlDirAndFlag], play: rtlRangePlay};
/** LTR: ArrowRight raises the value and moves the thumb right. */
export const KeyboardLtr: Story = {
  play: async ({canvasElement}) => {
    const first = (await within(canvasElement).findAllByRole('slider'))[0] as HTMLElement;
    first.focus();
    const x0 = first.getBoundingClientRect().left;
    await userEvent.keyboard('{ArrowRight}');
    await expect(first).toHaveAttribute('aria-valuenow', '21');
    await expect(first.getBoundingClientRect().left).toBeGreaterThan(x0);
  },
};
