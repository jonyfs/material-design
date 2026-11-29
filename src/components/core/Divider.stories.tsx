import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Divider} from './Divider';

const meta = {
  title: 'Core/Divider',
  component: Divider,
  tags: ['autodocs'],
  args: {variant: 'full', vertical: false},
  argTypes: {
    variant: {control: 'select', options: ['full', 'inset', 'middle-inset']},
    vertical: {control: 'boolean'},
  },
  decorators: [(Story) => <View style={{height: 120, width: '100%', maxWidth: 320}}><Story /></View>],
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Inset: Story = {args: {variant: 'inset'}};
export const MiddleInset: Story = {args: {variant: 'middle-inset'}};
export const Vertical: Story = {args: {vertical: true}};
