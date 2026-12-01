import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Timeline} from './Timeline';

const meta = {
  title: 'Collections/Timeline',
  tags: ['autodocs'],
  component: Timeline,
  args: {
    events: [
      {key: '1', title: 'Order placed', time: '09:00', status: 'done'},
      {key: '2', title: 'Packed', time: '11:30', body: 'Your items are packed.', status: 'done'},
      {key: '3', title: 'Out for delivery', time: '14:10', status: 'current'},
      {key: '4', title: 'Delivered', status: 'upcoming'},
    ],
  },
  argTypes: {
    events: {control: 'object'},
    labels: {control: 'object'},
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
export const LongText: Story = {
  args: {
    events: [
      {key: '1', title: 'Your order was received and is waiting for payment confirmation', time: '09:00 AM', status: 'done'},
      {key: '2', title: 'Package handed to the carrier at the regional sorting facility', time: 'Yesterday, 11:30 AM', body: 'The carrier will email a tracking link as soon as the package leaves the facility.', status: 'current'},
    ],
  },
};
/** `labels` replaces the status words read in each item's accessible name (screen readers read "Out for delivery, underway"). */
export const CustomLabels: Story = {
  args: {labels: {inProgress: 'underway', done: 'finished', upcoming: 'queued', error: 'failed'}},
};
