import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {Animated} from 'react-native';
import {countAnimated, wait} from '../../testing/motionProbe';
import {Skeleton, SkeletonGroup} from './Skeleton';

const meta = {
  title: 'Collections/Skeleton',
  tags: ['autodocs'],
  component: Skeleton,
  args: {variant: 'text', lines: 3},
  argTypes: {
    variant: {control: 'select', options: ['text', 'circle', 'rect']},
    lines: {control: 'number'},
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Circle: Story = {args: {variant: 'circle', width: 48, height: 48}};
export const Rect: Story = {args: {variant: 'rect', width: 240, aspectRatio: 16 / 9}};

let spy: ReturnType<typeof countAnimated>;
const spyLoop = () => { spy = countAnimated(Animated, ['loop']); return spy.restore; };
const bars = (canvas: HTMLElement) => Array.from(canvas.querySelectorAll<HTMLElement>('[aria-hidden="true"] > div'));
const opacities = (canvas: HTMLElement) => bars(canvas).map((b) => getComputedStyle(b).opacity);

/* The Motion toolbar global forces the shared `useReducedMotion` on; no pulse loop starts and the bars hold at a static 75%. */
export const ReducedMotion: Story = {
  globals: {motion: 'reduced'},
  beforeEach: spyLoop,
  play: async ({canvasElement}) => {
    await expect(bars(canvasElement).length).toBeGreaterThan(0);
    await wait(200);
    await expect(spy.calls.loop).toBe(0);
    for (const o of opacities(canvasElement)) await expect(Number(o)).toBeCloseTo(0.75, 2);
  },
};

/* Control: under full motion the same bars start their pulse loop and are not parked at 75%. */
export const PulsesUnderFullMotion: Story = {
  globals: {motion: 'full'},
  beforeEach: spyLoop,
  play: async ({canvasElement}) => {
    await expect(spy.calls.loop).toBeGreaterThan(0);
    for (const o of opacities(canvasElement)) await expect(Number(o)).not.toBeCloseTo(0.75, 2);
  },
};

/* #232: inside a SkeletonGroup the bars share the group's pulse, so a group of four runs one loop, not five. */
export const GroupRunsOneLoop: Story = {
  globals: {motion: 'full'},
  beforeEach: spyLoop,
  render: (args) => (
    <SkeletonGroup label="Loading profile">
      <Skeleton variant="circle" width={40} />
      <Skeleton {...args} />
      <Skeleton variant="text" lines={2} />
      <Skeleton variant="rect" width={240} />
    </SkeletonGroup>
  ),
  play: async () => {
    await wait(100);
    await expect(spy.calls.loop).toBe(1);
  },
};
