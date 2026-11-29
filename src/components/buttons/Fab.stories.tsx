import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Fab} from './Fab';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Buttons/Fab',
  component: Fab,
  tags: ['autodocs'],
  args: {variant: 'primary', size: 'medium', icon: <Icon name="add" />, accessibilityLabel: 'Create'},
  argTypes: {
    variant: {control: 'select', options: ['surface', 'primary', 'secondary', 'tertiary']},
    size: {control: 'select', options: ['small', 'medium', 'large']},
    label: {control: 'text'},
  },
} satisfies Meta<typeof Fab>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Surface: Story = {args: {variant: 'surface'}};
export const Secondary: Story = {args: {variant: 'secondary'}};
export const Tertiary: Story = {args: {variant: 'tertiary'}};
export const Small: Story = {args: {size: 'small'}};
export const Large: Story = {args: {size: 'large'}};
export const Extended: Story = {args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: 'Compose'}};

/** A long extended label wraps inside the FAB instead of overflowing its container. */
export const LongLabelNarrow: Story = {
  args: {label: 'Compose a new message to your whole team', icon: <Icon name="edit" />},
  render: (args) => (
    <View style={{width: 220}}>
      <Fab {...args} />
    </View>
  ),
};

export const Rtl: Story = {
  args: {label: 'Compose', icon: <Icon name="edit" />},
  render: (args) => (
    <View style={{direction: 'rtl', width: 240} as object}>
      <Fab {...args} />
    </View>
  ),
};
