import {ThemedText} from './StoryText';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {List, ListItem} from './List';

const meta = {
  title: 'Collections/List',
  component: List,
  tags: ['autodocs'],
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <List>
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
