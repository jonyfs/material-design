import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {sampleApart, wait} from '../../testing/motionProbe';
import {LoadingIndicator} from './LoadingIndicator';

const meta = {
  title: 'Expressive/LoadingIndicator',
  tags: ['autodocs'],
  component: LoadingIndicator,
  args: {size: 48, contained: false},
  argTypes: {
    size: {control: {type: 'range', min: 24, max: 160, step: 4}},
    contained: {control: 'boolean'},
    color: {control: 'color'},
  },
} satisfies Meta<typeof LoadingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Contained: Story = {args: {contained: true}};
export const Large: Story = {args: {size: 120}};
export const CustomColor: Story = {args: {color: '#d0021b'}};

const parts = (root: HTMLElement) => {
  const svg = root.querySelector('svg')!;
  return {path: svg.querySelector('path')!, mover: svg.parentElement!};
};
const force = (reduced: boolean) => () => {
  (globalThis as any).__mdReducedMotion = reduced;
  return () => { delete (globalThis as any).__mdReducedMotion; };
};

const commits = {count: 0};
/** It morphs and turns while React stays idle: no commit anywhere in its tree. */
export const NoRenderPerFrame: Story = {
  beforeEach: force(false),
  render: (args) => (
    <React.Profiler id="indicator" onRender={() => { commits.count += 1; }}>
      <LoadingIndicator {...args} />
    </React.Profiler>
  ),
  play: async ({canvasElement}) => {
    const {path, mover} = parts(canvasElement);
    await wait(100);
    const before = commits.count;
    const drawn = new Set<string>();
    const turned = new Set<string>();
    await waitFor(() => {
      drawn.add(path.getAttribute('d')!);
      turned.add(getComputedStyle(mover).transform);
      expect(drawn.size).toBeGreaterThan(5);
      expect(turned.size).toBeGreaterThan(5);
    }, {timeout: 10000, interval: 40});
    await expect(commits.count).toBe(before);
  },
};

/** Unmounted, it leaves the path alone: nothing goes on running. */
export const StopsOnUnmount: Story = {
  beforeEach: force(false),
  render: function Unmounts(args) {
    const [on, setOn] = React.useState(true);
    return <>{on ? <LoadingIndicator {...args} /> : null}<button type="button" onClick={() => setOn(false)}>Remove</button></>;
  },
  play: async ({canvas, canvasElement, userEvent}) => {
    const {path} = parts(canvasElement);
    const start = path.getAttribute('d');
    await waitFor(() => expect(path.getAttribute('d')).not.toBe(start));
    await userEvent.click(canvas.getByRole('button', {name: 'Remove'}));
    await expect(path.isConnected).toBe(false);
    const [a, b] = await sampleApart(() => path.getAttribute('d'), 800);
    await expect(a).toBe(b);
  },
};

/** Reduced motion: no morph and no turn, a slow fade shows that it is still working. */
export const ReducedMotion: Story = {
  beforeEach: force(true),
  play: async ({canvasElement}) => {
    const {path, mover} = parts(canvasElement);
    const [a, b] = await sampleApart(() => ({d: path.getAttribute('d'), transform: getComputedStyle(mover).transform}), 700);
    await expect(a).toEqual(b);
    await expect(a.transform).toBe('none');
    const seen = new Set<string>();
    await waitFor(() => { seen.add(getComputedStyle(mover).opacity); expect(seen.size).toBeGreaterThan(3); }, {timeout: 5000});
    await expect(Math.min(...[...seen].map(Number))).toBeGreaterThanOrEqual(0.5);
  },
};

/** The spoken name defaults to "Loading" and can be replaced, for a translation or a more specific message. */
export const CustomLabel: Story = {
  args: {accessibilityLabel: 'Loading messages'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading messages'})).toBeInTheDocument();
  },
};
export const DefaultLabel: Story = {
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toBeInTheDocument();
  },
};
