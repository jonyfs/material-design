import React from 'react';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Button} from '../buttons/Button';
import {DataReadout} from './DataReadout';
import {expectTabOrder, expectFocusKeptOnEnter} from '../../testing/expectKeyboardFocus';
import {futuristDecorator, OutsideFuturist} from './OutsideFuturist';

const VERDICT = "Reads colour roles only. The monospace face is the theme typeface.mono.";

const meta = {
  title: 'Futurist/DataReadout',
  tags: ['autodocs'],
  component: DataReadout,
  args: {label: 'Core temperature', value: 72.4, unit: '°C', size: 'md', accent: 'primary', live: false},
  argTypes: {
    size: {control: 'inline-radio', options: ['sm', 'md', 'lg']},
    accent: {control: 'select', options: ['primary', 'secondary', 'tertiary', 'error']},
    live: {control: 'boolean'},
    label: {control: 'text'},
    unit: {control: 'text'},
  },
  decorators: [futuristDecorator()],
} satisfies Meta<typeof DataReadout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const TrendUp: Story = {args: {trend: {direction: 'up', label: '+2.1%'}, accent: 'tertiary'}};
export const TrendDown: Story = {args: {trend: {direction: 'down', label: '-4.8%'}, accent: 'error'}};
export const Small: Story = {args: {size: 'sm'}};
export const Large: Story = {args: {size: 'lg', accent: 'secondary'}};

/** With `live`, a changing numeric value animates instead of snapping. */
export const Live: Story = {
  args: {live: true},
  render: (args) => {
    const [v, setV] = React.useState(Number(args.value));
    return (
      <View style={{gap: 16, alignItems: 'flex-start'}}>
        <DataReadout {...args} value={v} />
        <Button onPress={() => setV(Math.round(Math.random() * 1000) / 10)}>Randomize</Button>
      </View>
    );
  },
};

/** The theme contract in the story: light and dark under a non-futurist theme (the Theme toolbar picks which). */
export const OutsideFuturistTheme: Story = {
  name: 'Outside the futurist theme',
  parameters: {outsideFuturist: true},
  render: (args, ctx) => (
    <OutsideFuturist globals={ctx.globals} verdict="yes" summary={VERDICT}>
      {() => (
        <View style={{gap: 16}}>
          <DataReadout {...args} />
          <DataReadout label="Throughput" value={842} unit="Gb/s" accent="tertiary" trend={{direction: 'up', label: '+2.1%'}} />
          <DataReadout label="Packet loss" value={1.8} unit="%" accent="error" trend={{direction: 'down', label: '-4.8%'}} />
        </View>
      )}
    </OutsideFuturist>
  ),
};

/* The Motion toolbar global forces the shared `useReducedMotion` on: a live value jumps to the new number instead of counting up. */
export const ReducedMotion: Story = {
  args: {live: true, value: 10, label: 'Load', unit: ''},
  globals: {motion: 'reduced'},
  render: (args) => {
    const [v, setV] = React.useState(10);
    return (
      <View style={{gap: 16, alignItems: 'flex-start'}}>
        <DataReadout {...args} value={v} />
        <Button onPress={() => setV(99)}>Set to 99</Button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const button = c.getByRole('button', {name: 'Set to 99'});
    /* #225: the story's one control takes Tab with a visible indicator; the readout itself is not a stop. */
    await expectTabOrder(canvasElement, [button]);
    button.blur();
    await userEvent.click(button);
    /* The count-up takes 400 ms; a 100 ms budget proves the value jumped. */
    await waitFor(() => expect(c.getByText('99')).toBeVisible(), {timeout: 100});
  },
};

/** Read as one unit, once: label, value, unit and trend are spoken as one phrase, and the drawn texts are hidden from
    assistive technology so nothing is announced twice. */
export const ReadAsOneUnit: Story = {
  args: {trend: {direction: 'up', label: '+2.1%'}},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByText('Core temperature: 72.4 °C, up +2.1%')).toBeInTheDocument();
    for (const drawn of ['Core temperature', '72.4', '°C']) {
      await expect(c.getByText(drawn).closest('[aria-hidden="true"]'), `"${drawn}" is announced a second time`).not.toBeNull();
    }
  },
};

/** While a live integer counts up, every frame shows an integer: the tween keeps the precision of its end points. */
export const LiveKeepsPrecision: Story = {
  args: {live: true, value: 10, label: 'Load', unit: ''},
  render: (args) => {
    const [v, setV] = React.useState(10);
    return (
      <View style={{gap: 16, alignItems: 'flex-start'}}>
        <DataReadout {...args} value={v} />
        <Button onPress={() => setV(99)}>Set to 99</Button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const seen = new Set<string>();
    await userEvent.click(c.getByRole('button', {name: 'Set to 99'}));
    const end = performance.now() + 600;
    while (performance.now() < end) {
      seen.add(c.getByText(/^\d+(\.\d+)?$/).textContent ?? '');
      await new Promise((r) => requestAnimationFrame(r));
    }
    await expect([...seen].filter((t) => /\d\.\d/.test(t)), `frames: ${[...seen].join(' | ')}`).toEqual([]);
    await expect(seen.size, 'it did count up through several frames').toBeGreaterThan(3);
  },
};

/** The figures take the theme's `typeface.mono`. */
export const ThemeMonoFace: Story = {
  render: function Render(args) {
    const base = useTheme();
    return (
      <ThemeContext.Provider value={{...base, typeface: {...base.typeface, mono: 'Acme Mono'}}}>
        <DataReadout {...args} />
      </ThemeContext.Provider>
    );
  },
  play: async ({canvas}) => {
    await expect(getComputedStyle(await canvas.findByText('°C')).fontFamily).toBe('"Acme Mono", ui-monospace, monospace');
  },
};

/** A `typescale.mono` set through `ThemeContext` wins over `typeface.mono`. */
export const TypescaleMonoWins: Story = {
  render: function Render(args) {
    const base = useTheme();
    return (
      <ThemeContext.Provider value={{...base, typescale: {...base.typescale, mono: {fontFamily: 'Acme Scale'}}, typeface: {...base.typeface, mono: 'Acme Mono'}} as typeof base}>
        <DataReadout {...args} />
      </ThemeContext.Provider>
    );
  },
  play: async ({canvas}) => {
    await expect(getComputedStyle(await canvas.findByText('°C')).fontFamily).toBe('"Acme Scale", ui-monospace, monospace');
  },
};
