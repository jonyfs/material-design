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
          'Touch only. ElasticPress listens to `onTouchStart`, `onTouchEnd` and `onTouchCancel` and nothing else, ' +
          'so a desktop mouse click does not spring it. To see the effect in Storybook, open the story on a touch ' +
          'device, or turn on touch emulation in the browser devtools (device toolbar) and press the button.',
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

/** Touch the button: it scales down and springs back. A single element, with no neighbour effect. Touch only. */
export const Default: Story = {
  render: (args) => (
    <ElasticPress {...args}>
      <Button onPress={() => {}}>Press me</Button>
    </ElasticPress>
  ),
};

/** Siblings in a row react to each other: touching one nudges the others outward. Touch only. */
export const Row: Story = {
  render: () => (
    <ElasticRow>
      <Button variant="tonal" onPress={() => {}}>One</Button>
      <Button variant="tonal" onPress={() => {}}>Two</Button>
      <Button variant="tonal" onPress={() => {}}>Three</Button>
    </ElasticRow>
  ),
};
