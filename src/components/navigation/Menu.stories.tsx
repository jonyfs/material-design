import React from 'react';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, Pressable} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {Menu, type MenuOption} from './Menu';
import {narrow, narrowRtl} from './storyFrames';

const options: MenuOption[] = [
  {key: 'edit', label: 'Edit', icon: <Icon name="edit" size={20} />, trailing: '⌘E'},
  {key: 'copy', label: 'Copy', icon: <Icon name="content_copy" size={20} />, trailing: '⌘C'},
  /* The divider draws after its item, so it sits on the item before Delete to set Delete apart. */
  {key: 'share', label: 'Share', icon: <Icon name="share" size={20} />, disabled: true, divider: true},
  {key: 'delete', label: 'Delete', icon: <Icon name="delete" size={20} />},
];

const meta = {
  title: 'Navigation/Menu',
  tags: ['autodocs'],
  component: Menu,
  args: {open: true, options, accessibilityLabel: 'Actions'},
  argTypes: {open: {control: 'boolean'}, accessibilityLabel: {control: 'text'}},
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Plain: Story = {args: {options: options.map(({icon, trailing, ...o}) => o)}};
export const WithDisabledItem: Story = {args: {options: options.slice(0, 3)}};
export const Closed: Story = {args: {open: false}};

/** Selecting an item reports its key. */
export const Interactive: Story = {
  render: (args) => {
    const [last, setLast] = React.useState<string>('none');
    const {colors, typescale} = useTheme();
    return (
      <>
        <Menu {...args} onSelect={(k) => setLast(k)} />
        <Text accessibilityLiveRegion="polite" style={[typescale.bodyMedium, {marginTop: 16, color: colors.onSurface}]}>
          Last selected: {last}
        </Text>
      </>
    );
  },
};

const longOptions: MenuOption[] = [
  {key: 'move', label: 'Move to another workspace and keep the sharing settings', icon: <Icon name="drive_file_move" size={20} />, trailing: '⌘⇧M'},
  {key: 'copy', label: 'Copy link', icon: <Icon name="link" size={20} />, trailing: '⌘L'},
];
/** A long label with a shortcut at 320dp: the label wraps, the shortcut keeps its width, and the row grows instead of clipping. */
export const LongLabelNarrow: Story = {args: {options: longOptions}, decorators: [narrow]};
export const LongLabelNarrowRtl: Story = {args: {options: longOptions}, decorators: [narrowRtl]};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="menuitem"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[0]);
  },
};

/** Web: Tab leaves the menu and Shift+Tab comes back to its active item (the first enabled one), not to the item the
 *  arrows last reached: the roving hook forgets the last focused item once focus leaves the group (#206, #262). */
export const TabReturnsToActiveItem: Story = {
  render: (args) => (
    <>
      <Menu {...args} />
      <Pressable accessibilityRole="button" accessibilityLabel="After menu" style={{width: 48, height: 48}} />
    </>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const item = (name: string) => canvas.getByRole('menuitem', {name: new RegExp('^' + name)});
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(4));
    item('Edit').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(item('Copy')).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', {name: 'After menu'})).toHaveFocus();
    await userEvent.tab({shift: true});
    await expect(item('Edit')).toHaveFocus();
  },
};
