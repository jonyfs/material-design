import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from './Button';

const meta = {
  title: 'Buttons/Button',
  component: Button,
  tags: ['autodocs'],
  args: {children: 'Save', variant: 'filled', size: 's'},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'tonal', 'elevated', 'outlined', 'text']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    disabled: {control: 'boolean'},
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Filled: Story = {};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const Disabled: Story = {args: {disabled: true}};
