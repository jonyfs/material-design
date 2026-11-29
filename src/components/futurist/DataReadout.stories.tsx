import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Button} from '../buttons/Button';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {DataReadout} from './DataReadout';

const meta = {
  title: 'Futurist/DataReadout',
  component: DataReadout,
  tags: ['autodocs'],
  args: {label: 'Core temperature', value: 72.4, unit: '°C', size: 'md', accent: 'primary', live: false},
  argTypes: {
    size: {control: 'inline-radio', options: ['sm', 'md', 'lg']},
    accent: {control: 'select', options: ['primary', 'secondary', 'tertiary', 'error']},
    live: {control: 'boolean'},
    label: {control: 'text'},
    unit: {control: 'text'},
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
