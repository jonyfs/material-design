import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Avatar, AvatarGroup} from './Avatar';

const photo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#6750a4"/><circle cx="48" cy="38" r="18" fill="#eaddff"/><rect x="18" y="62" width="60" height="40" rx="20" fill="#eaddff"/></svg>',
  );

const meta = {
  title: 'Core/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  args: {name: 'Ada Lovelace', size: 'm', shape: 'circle'},
  argTypes: {
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    shape: {control: 'select', options: ['circle', 'rounded']},
    status: {control: 'select', options: [undefined, 'online', 'away', 'busy', 'offline']},
    name: {control: 'text'},
    src: {control: 'text'},
    icon: {control: 'text'},
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};
export const Image: Story = {args: {src: photo}};
export const IconFallback: Story = {args: {name: '', icon: 'person'}};
export const Rounded: Story = {args: {shape: 'rounded'}};
export const WithStatus: Story = {args: {status: 'online'}};
export const Large: Story = {args: {size: 'xl', status: 'busy'}};

export const Group: Story = {
  render: () => (
    <AvatarGroup
      max={3}
      people={[{name: 'Ada Lovelace'}, {name: 'Grace Hopper'}, {name: 'Alan Turing'}, {name: 'Linus Torvalds'}, {name: 'Margaret Hamilton'}]}
    />
  ),
};
