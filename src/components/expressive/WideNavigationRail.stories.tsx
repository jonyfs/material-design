import React from 'react';
import {expectFocusRing, expectStateLayers} from '../../testing/expectStateLayer';
import {expectIconSize} from '../../testing/expectIconSize';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {WideNavigationRail, ModalWideNavigationRail} from './WideNavigationRail';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {Button} from '../buttons/Button';
import {Badge} from '../core/Badge';
import {rtlDirOnly} from '../../testing/rtlFrames';

const items = [
  {key: 'inbox', label: 'Inbox', icon: <Icon name="inbox" />},
  {key: 'sent', label: 'Sent', icon: <Icon name="send" />},
  {key: 'drafts', label: 'Drafts', icon: <Icon name="draft" />},
  {key: 'trash', label: 'Trash', icon: <Icon name="delete" />},
];

const meta = {
  title: 'Expressive/WideNavigationRail',
  component: WideNavigationRail,
  tags: ['autodocs'],
  args: {items, activeKey: 'inbox', expanded: false},
  argTypes: {
    expanded: {control: 'boolean'},
    activeKey: {control: 'select', options: items.map((i) => i.key)},
    onChange: {action: 'change'},
  },
} satisfies Meta<typeof WideNavigationRail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Collapsed: Story = {args: {expanded: false}};
export const Expanded: Story = {args: {expanded: true}};
export const WithHeader: Story = {
  args: {expanded: true, header: <IconButton variant="standard" icon={<Icon name="menu" />} accessibilityLabel="Menu" />},
};
export const Interactive: Story = {
  render: (args) => {
    const [key, setKey] = React.useState('inbox');
    const [expanded, setExpanded] = React.useState(true);
    return (
      <WideNavigationRail
        {...args}
        activeKey={key}
        expanded={expanded}
        onChange={setKey}
        header={<IconButton variant="standard" icon={<Icon name="menu" />} accessibilityLabel="Toggle rail" onPress={() => setExpanded((e) => !e)} />}
      />
    );
  },
};
export const Modal: Story = {render: (args) => <ModalWideNavigationRail {...args} />};

/** Web: a nav landmark with exactly one aria-current=page destination, and no tab role. */
export const AriaCurrent: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-current="page"]')).toHaveLength(1));
    await expect(canvasElement.querySelector('[role="navigation"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[role="tab"]')).toBeNull();
  },
};

/** Web: every destination icon is 24dp, not the 14px default of an untinted glyph. */
export const IconSize: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    await expectIconSize(canvasElement, 24);
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    /* A roving-tabindex group: only the active destination is a Tab stop, so the focus layer is checked on a programmatic focus. */
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[1], {programmaticFocus: true});
  },
};

/** Roving focus: Up and Down move focus between destinations, Home and End go to the ends, Enter and Space activate. */
export const ArrowKeysMoveFocus: Story = {
  args: {onChange: fn()},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    const buttons = await c.findAllByRole('button');
    buttons[0].focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(buttons[1]).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(buttons[0]).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(buttons[buttons.length - 1]).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(buttons[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    await expect(args.onChange).toHaveBeenCalledWith('sent');
  },
};

/** The rail is vertical, so under dir="rtl" Up and Down still move and the horizontal arrows do nothing (no mirroring to apply). */
export const ArrowKeysInRtl: Story = {
  decorators: [rtlDirOnly],
  play: async ({canvasElement}) => {
    const buttons = await within(canvasElement).findAllByRole('button');
    buttons[0].focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(buttons[1]).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(buttons[1]).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(buttons[0]).toHaveFocus();
  },
};

/**
 * Keyboard entry (#228): Tab from outside the rail lands on the active destination, the only Tab stop, with a visible focus ring.
 * Tab leaves the rail in one step and Shift+Tab comes back to the active destination, not to the last one the arrows reached.
 */
export const TabReachesActiveDestination: Story = {
  args: {activeKey: 'sent'},
  render: (args) => (
    <>
      <Button variant="text">Before rail</Button>
      <WideNavigationRail {...args} />
      <Button variant="text">After rail</Button>
    </>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const dest = (name: string) => c.getByRole('button', {name});
    await waitFor(() => expect(dest('Sent')).toBeInTheDocument());
    c.getByRole('button', {name: 'Before rail'}).focus();
    await userEvent.tab();
    await expect(dest('Sent')).toHaveFocus();
    await waitFor(() => expectFocusRing(dest('Sent')));
    await userEvent.keyboard('{ArrowDown}');
    await expect(dest('Drafts')).toHaveFocus();
    await waitFor(() => expectFocusRing(dest('Drafts')));
    await userEvent.tab();
    await expect(c.getByRole('button', {name: 'After rail'})).toHaveFocus();
    await userEvent.tab({shift: true});
    await expect(dest('Sent')).toHaveFocus();
    await userEvent.tab({shift: true});
    await expect(c.getByRole('button', {name: 'Before rail'})).toHaveFocus();
  },
};

/** The same keyboard entry under dir="rtl". */
export const TabReachesActiveDestinationRtl: Story = {...TabReachesActiveDestination, decorators: [rtlDirOnly]};

/** The same keyboard entry in dark mode: the ring is read against the dark surface. */
export const TabReachesActiveDestinationDark: Story = {...TabReachesActiveDestination, globals: {mode: 'dark'}};

const badged = items.map((it) => (it.key === 'inbox' ? {...it, badge: <Badge count={3} label="new" />} : it));

/** A collapsed rail still shows the badge on the icon, and the destination's name carries the count: "Inbox, 3 new". */
export const CollapsedBadge: Story = {
  args: {items: badged, activeKey: 'sent', expanded: false},
  play: async ({canvasElement}) => {
    const inbox = await within(canvasElement).findByRole('button', {name: 'Inbox, 3 new'});
    await expect(within(inbox).getByText('3')).toBeVisible();
  },
};

/** Expanded, the badge sits at the end of the row and the name carries the count too. */
export const ExpandedBadge: Story = {
  args: {items: badged, activeKey: 'sent', expanded: true},
  play: async ({canvasElement}) => {
    const inbox = await within(canvasElement).findByRole('button', {name: 'Inbox, 3 new'});
    await expect(within(inbox).getByText('3')).toBeVisible();
  },
};

/** `accessibilityLabel` names the landmark, so two navigation landmarks on a screen can be told apart. */
export const Named: Story = {
  args: {accessibilityLabel: 'Sections'},
  play: async ({canvasElement}) => {
    await expect(canvasElement.querySelector('[role="navigation"]')).toHaveAccessibleName('Sections');
  },
};
