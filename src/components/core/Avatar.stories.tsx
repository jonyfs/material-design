import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Avatar, AvatarGroup} from './Avatar';

const photo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#6750a4"/><circle cx="48" cy="38" r="18" fill="#eaddff"/><rect x="18" y="62" width="60" height="40" rx="20" fill="#eaddff"/></svg>',
  );

const meta = {
  title: 'Core/Avatar',
  tags: ['autodocs'],
  component: Avatar,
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

export const Default: Story = {};
export const Anonymous: Story = {args: {name: '', icon: 'person', status: 'offline'}};
export const SingleWord: Story = {args: {name: 'Marina'}};
export const LongName: Story = {args: {name: 'Maria da Conceicao de Albuquerque Montenegro', size: 'xs'}};
export const Rtl: Story = {
  args: {status: 'online', size: 'xl'},
  decorators: [(Story) => <View style={{direction: 'rtl', width: 120} as object}><Story /></View>],
};

export const GroupOverflowRtl: Story = {
  render: () => (
    <View style={{direction: 'rtl'} as object}>
      <AvatarGroup
        max={2}
        people={Array.from({length: 120}, (_, i) => ({name: 'Person ' + i}))}
      />
    </View>
  ),
};

export const Group: Story = {
  render: () => (
    <AvatarGroup
      max={3}
      people={[{name: 'Ada Lovelace'}, {name: 'Grace Hopper'}, {name: 'Alan Turing'}, {name: 'Linus Torvalds'}, {name: 'Margaret Hamilton'}]}
    />
  ),
};
