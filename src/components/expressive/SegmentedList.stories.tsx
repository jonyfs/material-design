import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {SegmentedList, StaticListItem} from './SegmentedList';
import {Icon} from '../core/Icon';

const items = [
  {headline: 'Wi-Fi', supporting: 'Connected to Home', leading: <Icon name="wifi" />},
  {headline: 'Bluetooth', supporting: 'On', leading: <Icon name="bluetooth" />},
  {headline: 'Airplane mode', leading: <Icon name="flight" />},
  {headline: 'Hotspot', supporting: 'Off', leading: <Icon name="wifi_tethering" />},
];

const meta = {
  title: 'Expressive/SegmentedList',
  tags: ['autodocs'],
  component: SegmentedList,
  args: {items},
  argTypes: {selectedIndex: {control: {type: 'number', min: 0, max: 3}}, onSelect: {action: 'select'}},
} satisfies Meta<typeof SegmentedList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Without onSelect the rows are static content, not controls. */
export const Default: Story = {args: {onSelect: undefined}};
export const Selected: Story = {args: {selectedIndex: 1}};
export const Interactive: Story = {
  render: (args) => {
    const [sel, setSel] = React.useState(0);
    return <SegmentedList {...args} selectedIndex={sel} onSelect={setSel} />;
  },
};
export const StaticItem: Story = {
  render: () => <StaticListItem leading={<Icon name="info" />} headline="Storage" supporting="12 GB of 64 GB used" />,
};

/** Web: the selected row publishes aria-pressed. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaPressed: Story = {
  args: {selectedIndex: 1, onSelect: () => {}},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-pressed="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-pressed="false"]')).not.toBeNull();
  },
};
