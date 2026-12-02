import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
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

/** Web: every row of a selectable list carries the shared layer, in the on-colour of its fill: hover, keyboard focus with the ring, pressed. The corners follow the row's own. */
export const StateLayers: Story = {
  args: {selectedIndex: 1, onSelect: () => {}},
  play: async ({canvasElement}) => {
    const rows = within(canvasElement).getAllByRole('button');
    await expectStateLayers(rows[0], {radius: 28});
    await expectStateLayers(rows[1], {radius: 4});
    await expectStateLayers(rows[3], {radius: 4});
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const StateLayersDark: Story = {...StateLayers, globals: {mode: 'dark'}};
