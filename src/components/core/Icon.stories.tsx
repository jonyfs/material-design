import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Icon} from './Icon';

const meta = {
  title: 'Core/Icon',
  tags: ['autodocs'],
  component: Icon,
  args: {name: 'home', size: 32},
  argTypes: {
    name: {control: 'text'},
    codepoint: {control: 'text'},
    size: {control: 'number'},
    color: {control: 'color'},
    filled: {control: 'boolean'},
    accessibilityLabel: {control: 'text'},
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ByCodepoint: Story = {args: {name: undefined, codepoint: 'e88a'}};
export const Filled: Story = {args: {filled: true}};
export const Labelled: Story = {args: {name: 'warning', accessibilityLabel: 'Warning'}};
export const Sizes: Story = {
  render: (args) => (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
      {[16, 24, 32, 48].map((s) => <Icon key={s} {...args} size={s} />)}
    </View>
  ),
};
