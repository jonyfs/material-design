import {ThemedText} from './StoryText';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {List, ListItem} from './List';
import {expect, waitFor, within} from 'storybook/test';

const meta = {
  title: 'Collections/List',
  tags: ['autodocs'],
  component: List,
  args: {testID: 'list'},
  argTypes: {testID: {control: 'text'}},
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <List {...args}>
      <ListItem headline="Inbox" />
      <ListItem headline="Drafts" supporting="3 unsaved messages" />
      <ListItem headline="Sent" supporting="Last sent today" trailing={<ThemedText>12</ThemedText>} />
    </List>
  ),
};
export const Pressable: Story = {
  render: () => (
    <List>
      <ListItem headline="Account" supporting="Manage your profile" onPress={() => {}} />
      <ListItem headline="Privacy" supporting="Control your data" onPress={() => {}} />
    </List>
  ),
};
export const LongText: Story = {
  render: () => (
    <List>
      <ListItem headline="Quarterly planning review with the entire regional leadership team" supporting="Moved to Thursday because the meeting room is unavailable and two required attendees are travelling that week" trailing={<ThemedText>10:30</ThemedText>} />
    </List>
  ),
};

/** A row whose visible text is short ("Edit") carries a longer name, a hint and a testID. */
export const AccessibleRow: Story = {
  render: () => (
    <List testID="settings-list">
      <ListItem headline="Edit" onPress={() => {}} accessibilityLabel="Edit shipping address" accessibilityHint="Opens the address form" testID="edit-row" />
      <ListItem headline="Privacy" supporting="Control your data" onPress={() => {}} />
    </List>
  ),
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await step('custom name, hint and testID reach the node', async () => {
      const row = canvas.getByRole('button', {name: 'Edit shipping address'});
      await expect(row).toHaveAttribute('aria-description', 'Opens the address form');
      await expect(row).toHaveAttribute('data-testid', 'edit-row');
      await expect(canvasElement.querySelector('[data-testid="settings-list"]')).not.toBeNull();
    });
    await step('without a label the row is named by its content', async () => {
      await expect(canvas.getByRole('button', {name: /Privacy.*Control your data/})).toBeInTheDocument();
    });
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  ...Pressable,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[0]);
  },
};
