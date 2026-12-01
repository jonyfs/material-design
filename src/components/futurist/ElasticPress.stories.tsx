import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Button} from '../buttons/Button';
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
