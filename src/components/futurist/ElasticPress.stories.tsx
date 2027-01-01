import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {View} from 'react-native';
import {Animated} from '../../rn';
import {Button} from '../buttons/Button';
import {ELASTIC_SPRING} from './elastic-value.js';
import {ElasticPress, ElasticRow} from './ElasticPress';
import {futuristDecorator, OutsideFuturist} from './OutsideFuturist';

const VERDICT = "Reads no theme token at all. It only animates its children.";

const meta = {
  title: 'Futurist/ElasticPress',
  tags: ['autodocs'],
  component: ElasticPress,
  args: {},
  parameters: {
    docs: {
      description: {
        component:
          'Reacts to touch, mouse, pen and keyboard. On touch screens it uses the React Native touch events; on the ' +
          'web it also listens to DOM pointer events and to Enter and Space, so pressing the button with a mouse or ' +
          'a keyboard springs it too. Native builds use the touch path only. Reduced motion disables the animation.',
      },
    },
  },
  decorators: [futuristDecorator()],
} satisfies Meta<typeof ElasticPress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press the button: it scales down and springs back, with mouse, touch or the keyboard (Tab to focus, then Enter or Space). A single element, with no neighbour effect. */
export const Default: Story = {
  render: (args) => (
    <ElasticPress {...args}>
      <Button onPress={() => {}}>Press me</Button>
    </ElasticPress>
  ),
};

/** Siblings in a row react to each other: pressing one nudges the others outward. */
export const Row: Story = {
  render: () => (
    <ElasticRow>
      <Button variant="tonal" onPress={() => {}}>One</Button>
      <Button variant="tonal" onPress={() => {}}>Two</Button>
      <Button variant="tonal" onPress={() => {}}>Three</Button>
    </ElasticRow>
  ),
};

/** The theme contract in the story: light and dark under a non-futurist theme (the Theme toolbar picks which). */
export const OutsideFuturistTheme: Story = {
  name: 'Outside the futurist theme',
  parameters: {outsideFuturist: true},
  render: (_args, ctx) => (
    <OutsideFuturist globals={ctx.globals} verdict="yes" summary={VERDICT}>
      {() => (
        <ElasticRow>
          <Button variant="tonal" onPress={() => {}}>One</Button>
          <Button variant="tonal" onPress={() => {}}>Two</Button>
          <Button variant="tonal" onPress={() => {}}>Three</Button>
        </ElasticRow>
      )}
    </OutsideFuturist>
  ),
};

/* Under Vitest react-native-web swaps in its Animated mock, where a spring jumps to its end value (see
   testing/motionProbe.ts), so a snap and a spring look the same on screen. The probe records what is sprung. */
function recordSprings() {
  const original = Animated.spring;
  const calls: {toValue: number; damping: number; useNativeDriver?: boolean}[] = [];
  (Animated as any).spring = (value: unknown, config: any) => { calls.push({toValue: config.toValue, damping: config.damping, useNativeDriver: config.useNativeDriver}); return original(value as any, config); };
  return {calls, restore: () => { (Animated as any).spring = original; }};
}
const sprungTo = (calls: {toValue: number; damping: number}[], v: number) => calls.filter((c) => c.toValue === v && c.damping === ELASTIC_SPRING.damping).length;

/* Probes for the play tests below. The transform is read from the computed style: matrix(a, b, c, d, tx, ty). */
const matrix = (el: Element) => {
  const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(el).transform);
  return m ? m[1]!.split(',').map(Number) : [1, 0, 0, 1, 0, 0];
};
/** Samples one number from `read` on every frame for `ms`, after `start` runs. */
async function sample(read: () => number, start: () => void, ms = 120) {
  const seen: number[] = [read()];
  start();
  const end = performance.now() + ms;
  while (performance.now() < end) {
    await new Promise((r) => requestAnimationFrame(r));
    seen.push(read());
  }
  return seen;
}
const press = (el: Element) => el.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
const release = () => window.dispatchEvent(new PointerEvent('pointerup', {bubbles: true}));
const cell = (canvas: HTMLElement, i: number) => canvas.querySelector(`[data-elastic-index="${i}"]`) as HTMLElement;

/** The press scale springs to 0.93 and back with the elastic spring, rather than snapping from React state. */
export const PressScaleSprings: Story = {
  render: (args) => (
    <ElasticPress {...args}>
      <Button onPress={() => {}}>Press me</Button>
    </ElasticPress>
  ),
  play: async ({canvasElement}) => {
    const button = await within(canvasElement).findByRole('button', {name: 'Press me'});
    const host = button.parentElement as HTMLElement;
    const probe = recordSprings();
    try {
      await sample(() => 0, () => press(button));
      await expect(sprungTo(probe.calls, 0.93)).toBe(1);
      await expect(matrix(host)[0]).toBeCloseTo(0.93, 3);
      await sample(() => 0, release);
      await expect(sprungTo(probe.calls, 1)).toBe(1);
      await expect(matrix(host)[0]).toBeCloseTo(1, 3);
    } finally {
      probe.restore();
    }
  },
};

function GrowingRow() {
  const [n, setN] = React.useState(2);
  return (
    <View style={{gap: 16}}>
      <Button variant="text" onPress={() => setN((k) => k + 1)}>Add a button</Button>
      <ElasticRow>
        {Array.from({length: n}, (_, i) => <Button key={i} variant="tonal" onPress={() => {}}>{`Item ${i + 1}`}</Button>)}
      </ElasticRow>
    </View>
  );
}

/** In a row the pressed child's scale springs too, and a child added after mount animates like the others. */
export const RowPressSpringsAndGrows: Story = {
  render: () => <GrowingRow />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await step('the pressed child scales with a spring', async () => {
      const probe = recordSprings();
      try {
        await sample(() => 0, () => press(canvas.getByRole('button', {name: 'Item 1'})));
        await expect(sprungTo(probe.calls, 0.93)).toBe(1);
        await expect(matrix(cell(canvasElement, 0))[0]).toBeCloseTo(0.93, 3);
        await sample(() => 0, release);
      } finally {
        probe.restore();
      }
    });
    await step('a child added after mount nudges when pressed', async () => {
      (await canvas.findByRole('button', {name: 'Add a button'})).click();
      const added = await canvas.findByRole('button', {name: 'Item 3'});
      const xs = await sample(() => matrix(cell(canvasElement, 2))[4]!, () => press(added));
      await expect(Math.min(...xs), `translateX frames ${xs.join(' ')}`).toBeLessThan(-1);
      await sample(() => 0, release);
    });
  },
};

/** A pointer press on a disabled child does not spring the row, as a keyboard press on it already does not. */
export const DisabledChildDoesNotSpring: Story = {
  render: () => (
    <ElasticRow>
      <Button variant="tonal" onPress={() => {}}>One</Button>
      <Button variant="tonal" disabled onPress={() => {}}>Two</Button>
      <Button variant="tonal" onPress={() => {}}>Three</Button>
    </ElasticRow>
  ),
  play: async ({canvasElement}) => {
    const disabled = await within(canvasElement).findByRole('button', {name: 'Two'});
    const moved = await sample(() => [0, 1, 2].reduce((m, i) => Math.max(m, Math.abs(matrix(cell(canvasElement, i))[4]!), Math.abs(1 - matrix(cell(canvasElement, i))[0]!)), 0), () => press(disabled));
    release();
    await expect(Math.max(...moved), `largest offset ${Math.max(...moved)}`).toBe(0);
  },
};

/** react-native-web has no native driver and warns when asked for one, so the web springs run in JS. */
export const WebSpringsSkipTheNativeDriver: Story = {
  render: (args) => (
    <ElasticPress {...args}>
      <Button onPress={() => {}}>Press me</Button>
    </ElasticPress>
  ),
  play: async ({canvas}) => {
    const button = await canvas.findByRole('button', {name: 'Press me'});
    const probe = recordSprings();
    try {
      await sample(() => 0, () => press(button));
      await sample(() => 0, release);
      await expect(probe.calls.length).toBeGreaterThan(0);
      await expect(probe.calls.every((c) => c.useNativeDriver === false)).toBe(true);
    } finally {
      probe.restore();
    }
  },
};
