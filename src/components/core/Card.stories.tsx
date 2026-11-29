import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text} from '../../rn';
import {Card} from './Card';

const body = (
  <>
    <Text style={{fontSize: 16, fontWeight: '500'}}>Card title</Text>
    <Text style={{fontSize: 14, marginTop: 4}}>Supporting text that describes the card content.</Text>
  </>
);

const meta = {
  title: 'Core/Card',
  component: Card,
  tags: ['autodocs'],
  args: {variant: 'elevated', children: body, style: {width: 320}},
  argTypes: {
    variant: {control: 'select', options: ['elevated', 'filled', 'outlined']},
    clip: {control: 'boolean'},
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Elevated: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const Pressable: Story = {args: {accessibilityLabel: 'Open card', onPress: () => {}}};
export const Clipped: Story = {args: {clip: true}};
