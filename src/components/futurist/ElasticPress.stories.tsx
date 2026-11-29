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
  decorators: [
    (Story) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode="dark" contrast="standard">
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof ElasticPress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press the button: it springs while its neighbour stays put. */
export const Default: Story = {
  render: (args) => (
    <ElasticPress {...args}>
      <Button onPress={() => {}}>Press me</Button>
    </ElasticPress>
  ),
};

/** Siblings in a row react to each other: pressing one nudges the others. */
export const Row: Story = {
  render: () => (
    <ElasticRow>
      <Button variant="tonal" onPress={() => {}}>One</Button>
      <Button variant="tonal" onPress={() => {}}>Two</Button>
      <Button variant="tonal" onPress={() => {}}>Three</Button>
    </ElasticRow>
  ),
};
