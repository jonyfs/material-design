import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Icon} from '../core/Icon';
import {AppBarRow, type AppBarAction} from './AppBarRow';
import {rtl} from './storyFrames';
import {expectExitIsInert} from '../../testing/expectExitIsInert';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';

const actions: AppBarAction[] = [
  {key: 'search', label: 'Search', icon: <Icon name="search" />},
  {key: 'star', label: 'Star', icon: <Icon name="star" />},
  {key: 'archive', label: 'Archive', icon: <Icon name="archive" />},
  {key: 'delete', label: 'Delete', icon: <Icon name="delete" />},
  {key: 'share', label: 'Share', icon: <Icon name="share" />, disabled: true},
];

const meta = {
  title: 'Navigation/AppBarRow',
  tags: ['autodocs'],
  component: AppBarRow,
  args: {actions},
  argTypes: {labels: {control: 'object'}},
  decorators: [(Story) => <View style={{width: 200, maxWidth: '100%', minHeight: 260}}><Story /></View>],
} satisfies Meta<typeof AppBarRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 200dp: three of the five actions fit, the rest sit behind the overflow button. */
export const Default: Story = {};
export const AllFit: Story = {args: {actions: actions.slice(0, 3)}};
export const Rtl: Story = {decorators: [rtl]};
export const CustomOverflowLabel: Story = {args: {labels: {overflow: 'More options'}}};

/** Web: choosing an overflow item from the keyboard (Enter opens, the arrows move, Enter runs) runs it, closes the menu and hands focus back to the overflow button,
 *  and the Enter that chose it does not reopen the menu on the button (#220). Escape does the same without running anything. */
export const OverflowFocusReturn: Story = {
  args: {actions: actions.map((a) => (a.key === 'delete' ? {...a, onPress: fn()} : a))},
  play: async ({canvasElement, args}) => {
    const canvas = within(canvasElement);
    const more = await canvas.findByRole('button', {name: 'More actions'});
    const del = args.actions.find((a) => a.key === 'delete')!.onPress as ReturnType<typeof fn>;
    more.focus();
    await userEvent.keyboard('{Enter}');
    /* Keyboard only: the menu opens with focus on its first item, and ArrowDown skips the disabled Share and wraps
       back to Delete, so the item is reached the way a keyboard user reaches it, never by a programmatic focus(). */
    const item = await canvas.findByRole('menuitem', {name: 'Delete'});
    await waitFor(() => expect(item).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(item).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(del).toHaveBeenCalledTimes(1);
    await expect(more).toHaveFocus();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{Enter}');
    await canvas.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(more).toHaveFocus();
  },
};

/** Web: the overflow menu fades out with its entries, and none of them can be pressed again on the way. */
export const OverflowExitIsInert: Story = {
  args: {actions: actions.map((a) => (a.key === 'delete' ? {...a, onPress: fn()} : a))},
  play: async ({canvasElement, args}) => {
    const canvas = within(canvasElement);
    const more = await canvas.findByRole('button', {name: 'More actions'});
    const del = args.actions.find((a) => a.key === 'delete')!.onPress as ReturnType<typeof fn>;
    more.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('menuitem', {name: 'Delete'})).toHaveFocus());
    await expectExitIsInert(canvasElement, {
      close: () => userEvent.keyboard('{Enter}'),
      calls: () => del.mock.calls.length,
      whileLeaving: async () => { await expect(more).toHaveAttribute('aria-expanded', 'false'); },
    });
    await expect(del).toHaveBeenCalledTimes(1);
  },
};

/** Web: when the row grows enough to show every action the menu is forgotten, so shrinking it again does not bring it back.
 *  The row is resized directly: a press on a resize button would dismiss the menu by itself. */
export const OverflowForgottenWhenAllFit: Story = {
  decorators: [(Story) => <View testID="row-frame"><Story /></View>],
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const frame = canvas.getByTestId('row-frame').firstElementChild as HTMLElement;
    const more = await canvas.findByRole('button', {name: 'More actions'});
    await userEvent.click(more);
    await canvas.findByRole('menu');
    frame.style.width = '400px';
    await waitFor(() => expect(canvas.queryByRole('button', {name: 'More actions'})).toBeNull());
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    frame.style.width = '200px';
    await expect(await canvas.findByRole('button', {name: 'More actions'})).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByRole('menu')).toBeNull();
  },
};
