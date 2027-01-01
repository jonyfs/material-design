import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectIconSize} from '../../testing/expectIconSize';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {Badge} from '../core/Badge';
import {Icon} from '../core/Icon';
import {NavigationDrawer, type DrawerSection} from './NavigationDrawer';
import {narrow, narrowRtl} from './storyFrames';

const sections: DrawerSection[] = [
  {
    items: [
      {key: 'inbox', label: 'Inbox', icon: <Icon name="inbox" />, badge: <Badge count={24} label="unread messages" />},
      {key: 'sent', label: 'Sent', icon: <Icon name="send" />},
      {key: 'drafts', label: 'Drafts', icon: <Icon name="drafts" />},
    ],
  },
  {
    header: 'Labels',
    items: [
      {key: 'work', label: 'Work', icon: <Icon name="label" />},
      {key: 'family', label: 'Family', icon: <Icon name="label" />},
    ],
  },
];

const meta = {
  title: 'Navigation/NavigationDrawer',
  tags: ['autodocs'],
  component: NavigationDrawer,
  args: {sections, activeKey: 'inbox', headline: 'Mail'},
  argTypes: {activeKey: {control: 'text'}, headline: {control: 'text'}},
  render: (args) => {
    const [key, setKey] = React.useState(args.activeKey);
    React.useEffect(() => setKey(args.activeKey), [args.activeKey]);
    return <NavigationDrawer {...args} activeKey={key} onChange={setKey} />;
  },
} satisfies Meta<typeof NavigationDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutHeadline: Story = {args: {headline: undefined}};
export const SingleSection: Story = {args: {sections: sections.slice(0, 1)}};

const longSections: DrawerSection[] = [
  {items: [
    {key: 'inbox', label: 'Inbox and priority conversations from people you work with every day', icon: <Icon name="inbox" />, badge: <Badge count={128} label="unread messages" />},
    {key: 'scheduled', label: 'Scheduled', icon: <Icon name="schedule" />},
  ]},
];
/** A label long enough to wrap, with a badge, in a 320dp column: the item grows past 56dp and the badge keeps its place. */
export const LongLabelNarrow: Story = {args: {sections: longSections, activeKey: 'inbox'}, decorators: [narrow]};
export const LongLabelNarrowRtl: Story = {args: {sections: longSections, activeKey: 'inbox'}, decorators: [narrowRtl]};

/** Web: a nav landmark with exactly one aria-current=page destination, and no tab role. */
export const AriaCurrent: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-current="page"]')).toHaveLength(1));
    /* One landmark, named, instead of one unnamed landmark per section. */
    const navs = canvasElement.querySelectorAll('[role="navigation"]');
    await expect(navs).toHaveLength(1);
    await expect(navs[0]).toHaveAttribute('aria-label', 'Mail');
    await expect(canvasElement.querySelector('[role="group"][aria-label="Labels"]')).not.toBeNull();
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

/** Web: a section with a header is a named group; a section without one is not an unnamed group. */
export const GroupsAreNamed: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    const groups = [...canvasElement.querySelectorAll<HTMLElement>('[role="group"]')];
    await expect(groups).toHaveLength(1);
    await expect(groups[0].getAttribute('aria-label')).toBe('Labels');
    await expect(canvasElement.querySelector('[role="group"]:not([aria-label])')).toBeNull();
    // The headerless section must not fall back to a tablist: its items are buttons, which a tablist may not contain.
    await expect(canvasElement.querySelector('[role="tablist"]')).toBeNull();
    await expect(canvasElement.querySelectorAll('[role="button"]').length).toBe(5);
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    // The drawer is a roving group: only the active destination takes Tab, so the state layer is checked by programmatic focus.
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[1], {programmaticFocus: true});
  },
};

/** A badge given as text or a number is drawn in a `Text`; react-native-web reports a bare one inside a `View`. */
export const TextBadge: Story = {
  args: {sections: [{items: [{key: 'inbox', label: 'Inbox', badge: '24'}, {key: 'sent', label: 'Sent', badge: 3}]}]},
  play: async ({canvas}) => {
    for (const text of ['24', '3']) {
      const badge = await canvas.findByText(text);
      await expect(badge.textContent).toBe(text);
      await expect(badge).toHaveAttribute('dir', 'auto');
    }
  },
};
