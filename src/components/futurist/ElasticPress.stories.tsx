import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Button} from '../buttons/Button';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {ElasticPress, ElasticRow} from './ElasticPress';

const meta = {
  title: 'Futurist/ElasticPress',
  component: ElasticPress,
  tags: ['autodocs'],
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
  decorators: [
    (Story, ctx) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode={ctx.globals.mode} contrast={ctx.globals.contrast}>
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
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
