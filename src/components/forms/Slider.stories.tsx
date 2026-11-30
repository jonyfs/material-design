import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {Slider} from './Slider';

const meta = {
  title: 'Forms/Slider',
  component: Slider,
  tags: ['autodocs'],
  args: {value: 40, min: 0, max: 100, step: 1, disabled: false, accessibilityLabel: 'Volume'},
  argTypes: {min: {control: 'number'}, max: {control: 'number'}, step: {control: 'number'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? 0);
    React.useEffect(() => setV(args.value ?? 0), [args.value]);
    return <Slider {...args} value={v} onValueChange={setV} />;
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stepped: Story = {args: {step: 10, value: 50}};
export const CustomRange: Story = {args: {min: -10, max: 10, value: 0}};
export const Disabled: Story = {args: {disabled: true}};
/** `valueText` is what a screen reader says instead of the bare number. */
export const WithSpokenValue: Story = {args: {value: 50, accessibilityLabel: 'Volume', valueText: 'Half volume'}};

/** Keyboard model: arrows step, Home/End jump, PageUp/PageDown take ten steps. */
export const KeyboardInteraction: Story = {
  args: {value: 40, min: 0, max: 100, step: 1},
  play: async ({canvasElement, step}) => {
    const slider = await within(canvasElement).findByRole('slider', {name: 'Volume'});
    slider.focus();
    await step('ArrowRight and ArrowUp add one step', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(slider).toHaveAttribute('aria-valuenow', '41');
      await userEvent.keyboard('{ArrowUp}');
      await expect(slider).toHaveAttribute('aria-valuenow', '42');
    });
    await step('ArrowLeft and ArrowDown remove one step', async () => {
      await userEvent.keyboard('{ArrowLeft}{ArrowDown}');
      await expect(slider).toHaveAttribute('aria-valuenow', '40');
    });
    await step('PageUp and PageDown move ten steps', async () => {
      await userEvent.keyboard('{PageUp}');
      await expect(slider).toHaveAttribute('aria-valuenow', '50');
      await userEvent.keyboard('{PageDown}{PageDown}');
      await expect(slider).toHaveAttribute('aria-valuenow', '30');
    });
    await step('Home and End jump to the ends', async () => {
      await userEvent.keyboard('{End}');
      await expect(slider).toHaveAttribute('aria-valuenow', '100');
      await userEvent.keyboard('{Home}');
      await expect(slider).toHaveAttribute('aria-valuenow', '0');
    });
  },
};
