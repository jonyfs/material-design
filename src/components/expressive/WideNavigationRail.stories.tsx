import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectIconSize} from '../../testing/expectIconSize';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {WideNavigationRail, ModalWideNavigationRail} from './WideNavigationRail';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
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
