import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {EmptyState} from './EmptyState';

const meta = {
  title: 'Collections/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  args: {variant: 'empty'},
  argTypes: {
    variant: {control: 'select', options: ['empty', 'noResults', 'error', 'offline']},
    compact: {control: 'boolean'},
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoResults: Story = {args: {variant: 'noResults'}};
export const ErrorState: Story = {args: {variant: 'error', action: {label: 'Retry'}}};
export const Offline: Story = {args: {variant: 'offline'}};
export const WithActions: Story = {args: {action: {label: 'Create project'}, secondaryAction: {label: 'Learn more'}}};
export const Compact: Story = {args: {compact: true}};
export const LongText: Story = {
  args: {variant: 'error', headline: 'We could not load your projects because the connection was interrupted', body: 'Check that you are online and try again. If the problem continues, your most recent changes are kept on this device.', action: {label: 'Try again'}, secondaryAction: {label: 'Contact support'}},
};
