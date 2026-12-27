import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Badge} from '../core/Badge';
import {Icon} from '../core/Icon';
import {shape} from '../../theme/tokens.js';
import {NavigationBar, type NavDestination} from './NavigationBar';
import {narrow, narrowRtl} from './storyFrames';
import {expectIconOnPill} from '../../testing/expectIconOnPill';
import {rtlDirOnly} from '../../testing/rtlFrames';

const destinations: NavDestination[] = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />, activeIcon: <Icon name="home" filled />},
  {key: 'search', label: 'Search', icon: <Icon name="search" />},
  {key: 'library', label: 'Library', icon: <Icon name="video_library" />, activeIcon: <Icon name="video_library" filled />},
  {key: 'profile', label: 'Profile', icon: <Icon name="person" />, activeIcon: <Icon name="person" filled />},
];

const meta = {
  title: 'Navigation/NavigationBar',
  component: NavigationBar,
  tags: ['autodocs'],
  args: {destinations, activeKey: 'home'},
  argTypes: {activeKey: {control: 'select', options: destinations.map((d) => d.key)}},
  render: (args) => {
    const [key, setKey] = React.useState(args.activeKey);
    React.useEffect(() => setKey(args.activeKey), [args.activeKey]);
    return <NavigationBar {...args} activeKey={key} onChange={setKey} />;
  },
} satisfies Meta<typeof NavigationBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ThreeDestinations: Story = {args: {destinations: destinations.slice(0, 3)}};
export const FiveDestinations: Story = {
  args: {destinations: [...destinations, {key: 'more', label: 'More', icon: <Icon name="more_horiz" />}]},
};

const longLabels: NavDestination[] = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />, badge: <Badge count={3} label="new" />},
  {key: 'orders', label: 'Orders and returns', icon: <Icon name="inventory_2" />},
  {key: 'messages', label: 'Messages', icon: <Icon name="mail" />},
  {key: 'account', label: 'Account settings', icon: <Icon name="person" />},
  {key: 'help', label: 'Help centre', icon: <Icon name="help" />},
];
/** Five destinations with two-word labels at 320dp: labels wrap under their icon instead of clipping, and the badge stays on the icon. */
export const LongLabelsNarrow: Story = {args: {destinations: longLabels}, decorators: [narrow]};
export const LongLabelsNarrowRtl: Story = {args: {destinations: longLabels}, decorators: [narrowRtl]};

/** Web: a navigation bar is a nav landmark and the current destination is aria-current=page, not a tab. */
export const AriaCurrent: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('navigation')).toBeTruthy();
    const items = await c.findAllByRole('button');
    await expect(items[0]).toHaveAttribute('aria-current', 'page');
    await expect(items[1]).not.toHaveAttribute('aria-current');
    await expect(c.queryByRole('tab')).toBeNull();
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    /* The layer sits on the 64x32 pill (a full pill, `shape.full`), not on the whole item. */
    /* A roving-tabindex group: only the active destination is a Tab stop, so the focus layer is checked on a programmatic focus. */
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[1], {radius: shape.full, programmaticFocus: true});
  },
};

/** Icons are 24dp (the web default for an untinted glyph is 14px) and readable on the active pill, also in dark. */
export const IconSize: Story = {
  globals: {mode: 'dark'},
  play: async ({canvasElement}) => {
    const items = await within(canvasElement).findAllByRole('button');
    await expectIconOnPill(items[0]);
  },
};

/** Roving focus: one Tab stop for the bar; Left and Right move focus between destinations (mirrored in RTL), Home and End go to the ends, Enter activates. */
export const ArrowKeysMoveFocus: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const items = await c.findAllByRole('button');
    items[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(items[1]).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(items[0]).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(items[items.length - 1]).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(items[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect(items[1]).toHaveAttribute('aria-current', 'page');
  },
};

/** Under dir="rtl" (the web page, flag off) the horizontal arrows mirror: ArrowLeft goes to the next destination, ArrowRight back. */
export const ArrowKeysMirrorInRtl: Story = {
  decorators: [rtlDirOnly],
  play: async ({canvasElement}) => {
    const items = await within(canvasElement).findAllByRole('button');
    items[0].focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(items[1]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(items[0]).toHaveFocus();
  },
};

/** `accessibilityLabel` names the landmark, so two navigation landmarks on a screen can be told apart. */
export const Named: Story = {
  args: {accessibilityLabel: 'Sections'},
  play: async ({canvasElement}) => {
    await expect(canvasElement.querySelector('[role="navigation"]')).toHaveAccessibleName('Sections');
  },
};
