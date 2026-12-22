import {ThemedText} from './StoryText';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Icon} from '../core/Icon';
import {Switch} from '../forms/Switch';
import {List, ListItem} from './List';
import {expect, fn, waitFor, within} from 'storybook/test';

const meta = {
  title: 'Collections/List',
  tags: ['autodocs'],
  component: List,
  args: {testID: 'list'},
  argTypes: {testID: {control: 'text'}},
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <List {...args}>
      <ListItem headline="Inbox" />
      <ListItem headline="Drafts" supporting="3 unsaved messages" />
      <ListItem headline="Sent" supporting="Last sent today" trailing={<ThemedText>12</ThemedText>} />
    </List>
  ),
};
export const Pressable: Story = {
  render: () => (
    <List>
      <ListItem headline="Account" supporting="Manage your profile" onPress={() => {}} />
      <ListItem headline="Privacy" supporting="Control your data" onPress={() => {}} />
    </List>
  ),
};
export const LongText: Story = {
  render: () => (
    <List>
      <ListItem headline="Quarterly planning review with the entire regional leadership team" supporting="Moved to Thursday because the meeting room is unavailable and two required attendees are travelling that week" trailing={<ThemedText>10:30</ThemedText>} />
    </List>
  ),
};

/** A row whose visible text is short ("Edit") carries a longer name, a hint and a testID. */
export const AccessibleRow: Story = {
  render: () => (
    <List testID="settings-list">
      <ListItem headline="Edit" onPress={() => {}} accessibilityLabel="Edit shipping address" accessibilityHint="Opens the address form" testID="edit-row" />
      <ListItem headline="Privacy" supporting="Control your data" onPress={() => {}} />
    </List>
  ),
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await step('custom name, hint and testID reach the node', async () => {
      const row = canvas.getByRole('button', {name: 'Edit shipping address'});
      await expect(row).toHaveAttribute('aria-description', 'Opens the address form');
      await expect(row).toHaveAttribute('data-testid', 'edit-row');
      await expect(canvasElement.querySelector('[data-testid="settings-list"]')).not.toBeNull();
    });
    await step('without a label the row is named by its content', async () => {
      await expect(canvas.getByRole('button', {name: /Privacy.*Control your data/})).toBeInTheDocument();
    });
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  ...Pressable,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[0]);
  },
};

/** `overline` sits above the headline and is read first. */
export const Overline: Story = {
  render: () => (
    <List>
      <ListItem overline="Overdue" headline="Water the plants" onPress={() => {}} />
      <ListItem overline="Due today" headline="Send the invoice" supporting="Two attachments are missing" leading={<Icon name="mail" size={24} />} onPress={() => {}} />
    </List>
  ),
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('button', {name: /Overdue.*Water the plants/})).toBeInTheDocument();
  },
};

/** Where a leading icon sits in its row: the distance between its centre and the row's centre. */
const offCentre = (row: HTMLElement, slot: HTMLElement) => {
  const r = row.getBoundingClientRect(), s = slot.getBoundingClientRect();
  return Math.abs((s.top + s.bottom) / 2 - (r.top + r.bottom) / 2);
};
/** Slots centre beside one or two lines of text, and align to the top beside more. */
export const SlotAlignment: Story = {
  render: () => (
    <List>
      <ListItem testID="one" headline="Inbox" leading={<Icon name="inbox" size={24} />} trailing={<ThemedText>3</ThemedText>} />
      <ListItem testID="two" headline="Drafts" supporting="3 unsaved messages" leading={<Icon name="draft" size={24} />} trailing={<ThemedText>3</ThemedText>} />
      <ListItem testID="three" overline="Due today" headline="Send the invoice" supporting="Two attachments are missing" leading={<Icon name="mail" size={24} />} trailing={<ThemedText>10:30</ThemedText>} />
      <View style={{width: 280}}>
        <ListItem testID="wrapped" headline="Quarterly planning review with the entire regional leadership team" supporting="Moved to Thursday because the meeting room is unavailable" leading={<Icon name="event" size={24} />} trailing={<ThemedText>10:30</ThemedText>} />
      </View>
    </List>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    for (const id of ['one', 'two']) {
      const row = canvas.getByTestId(id);
      await expect(offCentre(row, row.firstElementChild as HTMLElement), id).toBeLessThan(1);
      await expect(offCentre(row, row.lastElementChild as HTMLElement), id).toBeLessThan(1);
    }
    for (const id of ['three', 'wrapped']) {
      const row = canvas.getByTestId(id);
      const top = row.getBoundingClientRect().top;
      await waitFor(() => expect(Math.round(row.firstElementChild!.getBoundingClientRect().top - top), id).toBe(12));
      await expect(Math.round(row.lastElementChild!.getBoundingClientRect().top - top), id).toBe(12);
    }
  },
};

/** A selected row takes the secondary container, and says so to assistive technology: pressed on a button, current on a static row. */
export const Selected: Story = {
  parameters: {a11y: {test: 'error'}},
  render: () => (
    <List>
      <ListItem headline="Inbox" supporting="12 unread" selected leading={<Icon name="inbox" size={24} />} trailing={<Icon name="check" size={24} />} onPress={() => {}} />
      <ListItem headline="Drafts" selected={false} leading={<Icon name="draft" size={24} />} onPress={() => {}} />
      <ListItem headline="Archive" leading={<Icon name="archive" size={24} />} onPress={() => {}} />
      <ListItem testID="static" headline="This device" selected />
    </List>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const inbox = canvas.getByRole('button', {name: /Inbox/, pressed: true});
    const drafts = canvas.getByRole('button', {name: /Drafts/, pressed: false});
    await expect(canvas.getByRole('button', {name: /Archive/})).not.toHaveAttribute('aria-pressed');
    await expect(canvas.getByTestId('static')).toHaveAttribute('aria-current', 'true');
    await expect(getComputedStyle(inbox).backgroundColor).not.toBe(getComputedStyle(drafts).backgroundColor);
  },
};

const blocked = fn();
/** Disabled follows the Button: the root keeps full opacity, each content part fades once, and a press does nothing. */
export const Disabled: Story = {
  parameters: {a11y: {test: 'error'}},
  beforeEach: () => { blocked.mockClear(); },
  render: () => (
    <List>
      <ListItem disabled headline="Backup" supporting="Unavailable offline" leading={<Icon name="backup" size={24} />} trailing={<ThemedText>Off</ThemedText>} onPress={blocked} />
      <ListItem disabled selected headline="Wi-Fi only" onPress={blocked} />
      <ListItem disabled headline="Roaming" trailing={<Switch value={false} disabled accessibilityLabel="Roaming" />} testID="switch-row" />
    </List>
  ),
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole('button', {name: /Backup/});
    await step('tones: icon, text and trailing at 38%, no container', async () => {
      await expectDisabledTones(row, {content: 3, container: 0});
    });
    await step('selected and disabled: a 12% container beside the content', async () => {
      await expectDisabledTones(canvas.getByRole('button', {name: /Wi-Fi only/}), {content: 1, container: 1});
    });
    await step('a slot that is disabled itself is not faded twice', async () => {
      const slot = canvas.getByRole('switch', {name: 'Roaming'});
      for (let n = slot.parentElement!; n !== canvasElement; n = n.parentElement!) await expect(getComputedStyle(n).opacity).toBe('1');
    });
    await step('it is announced as disabled and does not press', async () => {
      await expect(row).toHaveAttribute('aria-disabled', 'true');
      row.click();
      await expect(blocked).not.toHaveBeenCalled();
    });
  },
};
export const DisabledDark: Story = {...Disabled, globals: {mode: 'dark'}};
export const SelectedDark: Story = {...Selected, globals: {mode: 'dark'}};
