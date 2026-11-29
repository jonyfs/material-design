import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Button} from './Button';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Buttons/Button',
  component: Button,
  tags: ['autodocs'],
  args: {children: 'Save changes', variant: 'filled', size: 's'},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'tonal', 'elevated', 'outlined', 'text']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    align: {control: 'select', options: ['center', 'start']},
    disabled: {control: 'boolean'},
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Elevated: Story = {args: {variant: 'elevated'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const TextButton: Story = {args: {variant: 'text', children: 'Learn more'}};
export const Disabled: Story = {args: {disabled: true}};
export const WithIcon: Story = {args: {icon: <Icon name="add" />, children: 'Add item'}};

/** A label longer than its container wraps inside the button instead of overflowing it. */
export const LongLabelNarrow: Story = {
  args: {children: 'Continue with your organisation account', icon: <Icon name="login" />},
  render: (args) => (
    <View style={{width: 200}}>
      <Button {...args} />
    </View>
  ),
};

export const LongLabelFullWidth: Story = {
  args: {children: 'Continue with your organisation account', variant: 'outlined', align: 'start'},
  render: (args) => (
    <View style={{width: '100%', maxWidth: 360}}>
      <Button {...args} style={{alignSelf: 'stretch'}} />
    </View>
  ),
};

export const Rtl: Story = {
  args: {children: 'Save changes', icon: <Icon name="add" />, trailingIcon: <Icon name="arrow_forward" />},
  render: (args) => (
    <View style={{direction: 'rtl', width: 280} as object}>
      <Button {...args} />
    </View>
  ),
};
