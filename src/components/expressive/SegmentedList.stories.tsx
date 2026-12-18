import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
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

/**
 * A list with `selectedIndex` is a single choice, so it uses the same pattern as SegmentedButton: a
 * radiogroup of radios with `aria-checked` (no `aria-pressed`), one Tab stop on the checked row, and
 * arrow keys that move focus and selection together.
 */
export const RadioSemantics: Story = {
  render: (args) => {
    const [sel, setSel] = React.useState(args.selectedIndex ?? 0);
    React.useEffect(() => setSel(args.selectedIndex ?? 0), [args.selectedIndex]);
    return <SegmentedList {...args} selectedIndex={sel} onSelect={setSel} />;
  },
  args: {selectedIndex: 1, accessibilityLabel: 'Connections'},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const radio = (name: RegExp) => canvas.getByRole('radio', {name});
    await step('the container is a named radiogroup of radios', async () => {
      await waitFor(() => expect(canvas.getByRole('radiogroup', {name: 'Connections'})).toBeInTheDocument());
      await expect(canvas.getAllByRole('radio')).toHaveLength(4);
      await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    });
    await step('rows publish aria-checked, never aria-pressed', async () => {
      await expect(radio(/Bluetooth/)).toHaveAttribute('aria-checked', 'true');
      await expect(radio(/Wi-Fi/)).toHaveAttribute('aria-checked', 'false');
      await expect(canvasElement.querySelector('[aria-pressed]')).toBeNull();
    });
    await step('Tab lands on the checked row only', async () => {
      await userEvent.tab();
      await expect(radio(/Bluetooth/)).toHaveFocus();
      await expect(radio(/Wi-Fi/)).toHaveAttribute('tabindex', '-1');
    });
    await step('ArrowDown and ArrowUp move focus and selection together', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(radio(/Airplane mode/)).toHaveFocus();
      await expect(radio(/Airplane mode/)).toHaveAttribute('aria-checked', 'true');
      await expect(radio(/Bluetooth/)).toHaveAttribute('aria-checked', 'false');
      await userEvent.keyboard('{ArrowUp}');
      await expect(radio(/Bluetooth/)).toHaveFocus();
      await expect(radio(/Bluetooth/)).toHaveAttribute('aria-checked', 'true');
    });
    await step('Home and End jump to the ends', async () => {
      await userEvent.keyboard('{End}');
      await expect(radio(/Hotspot/)).toHaveAttribute('aria-checked', 'true');
      await userEvent.keyboard('{Home}');
      await expect(radio(/Wi-Fi/)).toHaveFocus();
    });
  },
};

/**
 * With `onSelect` but no `selectedIndex` the rows are actions (open a contact, a ticket), not a choice:
 * a group of buttons with no pressed or checked state and no roving focus, so arrow keys never fire an action.
 */
export const ActionRows: Story = {
  args: {selectedIndex: undefined, onSelect: () => {}},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('button')).toHaveLength(4));
    await expect(canvas.queryAllByRole('radio')).toHaveLength(0);
    await expect(canvasElement.querySelector('[aria-pressed]')).toBeNull();
    await expect(canvasElement.querySelector('[aria-checked]')).toBeNull();
  },
};

/** Web: every row of a selectable list carries the shared layer, in the on-colour of its fill: hover, keyboard focus with the ring, pressed. The corners follow the row's own. */
export const StateLayers: Story = {
  args: {selectedIndex: 1, onSelect: () => {}},
  play: async ({canvasElement}) => {
    const rows = within(canvasElement).getAllByRole('radio');
    /* A radiogroup has one Tab stop (roving tabindex), so rows are focused programmatically. */
    await expectStateLayers(rows[0], {radius: 28, programmaticFocus: true});
    await expectStateLayers(rows[1], {radius: 4, programmaticFocus: true});
    await expectStateLayers(rows[3], {radius: 4, programmaticFocus: true});
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const StateLayersDark: Story = {...StateLayers, globals: {mode: 'dark'}};
