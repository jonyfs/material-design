import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Breadcrumbs} from './Breadcrumbs';

const go = () => {};
const items = [
  {label: 'Home', onPress: go},
  {label: 'Products', onPress: go},
  {label: 'Phones', onPress: go},
  {label: 'Android', onPress: go},
  {label: 'Pixel 9'},
];

const meta = {
  title: 'Navigation/Breadcrumbs',
  component: Breadcrumbs,
  tags: ['autodocs'],
  args: {items, maxItems: 4, lastIsCurrent: true},
  argTypes: {
    maxItems: {control: {type: 'number', min: 2, max: 8}},
    lastIsCurrent: {control: 'boolean'},
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Short: Story = {args: {items: items.slice(0, 3)}};
export const NoCurrentPage: Story = {args: {items: items.slice(0, 4), lastIsCurrent: false}};
export const CollapsedTrail: Story = {args: {maxItems: 3}};
export const CustomLabels: Story = {
  args: {labels: {navigation: 'You are here', showMore: (n: number) => `Expand ${n} hidden levels`}},
};
