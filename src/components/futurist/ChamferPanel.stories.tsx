import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {ChamferPanel} from './ChamferPanel';

const meta = {
  title: 'Futurist/ChamferPanel',
  component: ChamferPanel,
  tags: ['autodocs'],
  args: {size: 'md', corners: 'diagonal', edge: false},
  argTypes: {
    size: {control: 'inline-radio', options: ['sm', 'md', 'lg']},
    corners: {control: 'inline-radio', options: ['diagonal', 'all']},
    edge: {control: 'boolean'},
  },
  render: (args) => (
    <ChamferPanel {...args} style={{maxWidth: 360}}>
      <Text style={{color: '#fff'}}>Telemetry channel online</Text>
    </ChamferPanel>
  ),
  decorators: [
    (Story) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode="dark" contrast="standard">
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof ChamferPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = {args: {size: 'sm'}};
export const Large: Story = {args: {size: 'lg'}};
export const AllCorners: Story = {args: {corners: 'all'}};
export const WithEdge: Story = {args: {edge: true}};
