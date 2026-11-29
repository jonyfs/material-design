import {Text} from 'react-native';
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
      <ListItem headline="Sent" supporting="Last sent today" trailing={<Text>12</Text>} />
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
