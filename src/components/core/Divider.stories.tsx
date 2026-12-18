import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {View} from '../../rn';
import {Divider} from './Divider';

const meta = {
  title: 'Core/Divider',
  tags: ['autodocs'],
  component: Divider,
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

/* A vertical rule separates items in a row, so it is drawn in a 120dp-tall row. It is the one box at most 1px wide,
   read against that row. */
const inRow: Story['render'] = (args) => (
  <View style={{flexDirection: 'row', height: 120, gap: 24}}>
    <View style={{width: 40}} />
    <Divider {...args} />
    <View style={{width: 40}} />
  </View>
);
const rule = (canvas: HTMLElement) => {
  const box = [...canvas.querySelectorAll<HTMLElement>('div')].find((n) => {
    const b = n.getBoundingClientRect();
    return b.width > 0 && b.width <= 1.01 && b.height > 0;
  })!;
  return {r: box.getBoundingClientRect(), p: (box.parentElement as HTMLElement).getBoundingClientRect()};
};

/** A vertical inset rule is shortened 16dp at both ends; it does not move sideways (#230). */
export const VerticalInset: Story = {
  args: {vertical: true, variant: 'inset'},
  render: inRow,
  play: async ({canvasElement}) => {
    const {r, p} = rule(canvasElement);
    await expect(r.top - p.top).toBeCloseTo(16, 0);
    await expect(p.bottom - r.bottom).toBeCloseTo(16, 0);
    await expect(r.left - p.left).toBeCloseTo(64, 0); // 40dp item + 24dp gap: no sideways margin
  },
};

/** A vertical middle-inset rule is shortened 16dp at its start (the top) only (#230). */
export const VerticalMiddleInset: Story = {
  args: {vertical: true, variant: 'middle-inset'},
  render: inRow,
  play: async ({canvasElement}) => {
    const {r, p} = rule(canvasElement);
    await expect(r.top - p.top).toBeCloseTo(16, 0);
    await expect(p.bottom - r.bottom).toBeCloseTo(0, 0);
    await expect(r.left - p.left).toBeCloseTo(64, 0);
  },
};
