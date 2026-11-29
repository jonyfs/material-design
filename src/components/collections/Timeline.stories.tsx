import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Timeline} from './Timeline';

const meta = {
  title: 'Collections/Timeline',
  component: Timeline,
  tags: ['autodocs'],
  args: {
    events: [
      {key: '1', title: 'Order placed', time: '09:00', status: 'done'},
      {key: '2', title: 'Packed', time: '11:30', body: 'Your items are packed.', status: 'done'},
      {key: '3', title: 'Out for delivery', time: '14:10', status: 'current'},
      {key: '4', title: 'Delivered', status: 'upcoming'},
    ],
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithError: Story = {
  args: {
    events: [
      {key: '1', title: 'Payment received', time: '09:00', status: 'done'},
      {key: '2', title: 'Delivery failed', time: '14:10', body: 'Nobody was home.', status: 'error'},
      {key: '3', title: 'Reschedule', status: 'upcoming'},
    ],
  },
};
