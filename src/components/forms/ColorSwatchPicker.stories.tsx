import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ColorSwatchPicker} from './ColorSwatchPicker';
import {within, expect, waitFor} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';

const swatches = [
  {value: '#B3261E', name: 'Red'}, {value: '#E8710A', name: 'Orange'}, {value: '#F9AB00', name: 'Yellow'},
  {value: '#188038', name: 'Green'}, {value: '#1A73E8', name: 'Blue'}, {value: '#9334E6', name: 'Purple'},
];

const meta = {
  title: 'Forms/ColorSwatchPicker',
  tags: ['autodocs'],
  component: ColorSwatchPicker,
  args: {swatches, label: 'Colour', size: 36, value: '#1A73E8'},
  argTypes: {size: {control: {type: 'range', min: 24, max: 64, step: 4}}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <ColorSwatchPicker {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof ColorSwatchPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoSelection: Story = {args: {value: undefined}};
export const Large: Story = {args: {size: 52}};
export const CustomLabel: Story = {args: {label: 'Calendar colour'}};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** A swatch reaches 48dp square; the cap per side keeps neighbouring swatches from overlapping, so 200% text reaches 50dp, not 96. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: 'Blue'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: 'Blue'})), {height: 50, width: 50});
  },
};

/** Web: each swatch radio publishes aria-checked. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaChecked: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-checked="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-checked="false"]')).not.toBeNull();
  },
};

/** Web: each swatch shows hover, keyboard focus with the ring, and pressed, shaped like the colour dot. Checked and unchecked alike. */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await expectStateLayers(canvas.getByRole('radio', {name: 'Blue'}), {radius: 18});
    await expectStateLayers(canvas.getByRole('radio', {name: 'Green'}), {radius: 18});
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const StateLayersDark: Story = {...StateLayers, globals: {mode: 'dark'}};
