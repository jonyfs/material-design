import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within, spyOn} from 'storybook/test';
import {Banner} from './Banner';

const meta = {
  title: 'Collections/Banner',
  tags: ['autodocs'],
  component: Banner,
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

/** The accessible name of the dismiss button can be replaced; the English default stays. */
export const DismissLabelOverride: Story = {
  args: {onDismiss: () => {}, dismissLabel: 'Close notice'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Close notice'})).toBeTruthy();
  },
};

let errors: ReturnType<typeof spyOn>;
/* #232: two actions with the same label must not collide on a React key (React warns and may drop one). */
export const DuplicateActionLabels: Story = {
  args: {actions: [{label: 'Open'}, {label: 'Open'}]},
  beforeEach: () => { errors = spyOn(console, 'error'); return () => errors.mockRestore(); },
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getAllByRole('button', {name: 'Open'})).toHaveLength(2);
    const keyWarnings = errors.mock.calls.filter((c: unknown[]) => String(c[0]).includes('same key'));
    await expect(keyWarnings).toHaveLength(0);
  },
};
