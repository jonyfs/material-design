import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Banner} from './Banner';

const meta = {
  title: 'Collections/Banner',
  component: Banner,
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}},
  args: {tone: 'info', title: 'Update available', children: 'A new version is ready to install.'},
  argTypes: {tone: {control: 'select', options: ['info', 'success', 'warning', 'error']}},
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Success: Story = {args: {tone: 'success', title: 'Saved', children: 'Your changes were saved.'}};
export const Warning: Story = {args: {tone: 'warning', title: 'Storage almost full', children: 'You have used 95% of your space.'}};
export const ErrorTone: Story = {args: {tone: 'error', title: 'Payment failed', children: 'Check your card details.'}};
export const WithActions: Story = {
  args: {actions: [{label: 'Later'}, {label: 'Update'}], onDismiss: () => {}},
};
export const LongText: Story = {
  args: {
    tone: 'warning', title: 'Your subscription renews automatically in 3 days unless you change your plan', onDismiss: () => {},
    children: 'We will charge the card ending in 4242. You can switch plans, update your card or cancel from billing settings at any time before then.',
    actions: [{label: 'Change plan'}, {label: 'Update payment method'}],
  },
};
