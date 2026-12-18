import React from 'react';
import {View, Animated} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Snackbar} from './Snackbar';
import {expect, waitFor, within} from 'storybook/test';

const meta = {
  title: 'Collections/Snackbar',
  tags: ['autodocs'],
  component: Snackbar,
  args: {children: 'Conversation archived', inline: true, multiline: false, showClose: false},
  argTypes: {
    multiline: {control: 'boolean'},
    showClose: {control: 'boolean'},
    inline: {control: 'boolean'},
  },
} satisfies Meta<typeof Snackbar>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: React.ComponentProps<typeof Snackbar>) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{gap: 16}}>
      <Button onPress={() => setOpen(true)}>Show snackbar</Button>
      <Snackbar {...props} open={open} onDismiss={() => setOpen(false)} />
    </View>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const WithAction: Story = {args: {action: {label: 'Undo'}}, render: (args) => <Demo {...args} />};
export const WithClose: Story = {args: {action: {label: 'Undo'}, showClose: true}, render: (args) => <Demo {...args} />};
export const Multiline: Story = {
  args: {multiline: true, action: {label: 'Retry'}, children: 'Could not sync your changes. Check your connection and try again.'},
  render: (args) => <Demo {...args} />,
};
export const LongMessage: Story = {
  args: {multiline: true, showClose: true, action: {label: 'Undo'}, children: 'Conversation archived. It will stay in All mail and can be found by searching, but it will no longer appear in your inbox.'},
  render: (args) => <Demo {...args} />,
};

/**
 * A host (or an app doing `toast?.msg ?? ''`) clears message and action the moment it closes. The exiting
 * bar must keep the last message and action for the whole fade instead of going empty.
 */
function ClearsOnClose() {
  const [shown, setShown] = React.useState<{msg: string} | undefined>({msg: 'Conversation archived'});
  return (
    <Snackbar
      inline
      open={!!shown}
      showClose
      onDismiss={() => setShown(undefined)}
      action={shown ? {label: 'Undo'} : undefined}>
      {shown?.msg}
    </Snackbar>
  );
}
export const ExitKeepsLastMessage: Story = {
  render: () => <ClearsOnClose />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Close'})).click(); // synchronous: the 200ms exit is still running
    await step('the exiting bar still shows the last message and action', async () => {
      await expect(canvas.getByText('Conversation archived')).toBeInTheDocument();
      await expect(canvas.getByRole('button', {name: 'Undo'})).toBeInTheDocument();
    });
    await step('then it is gone', async () => {
      await waitFor(() => expect(canvas.queryByText('Conversation archived')).toBeNull());
    });
  },
};

/**
 * Leaving takes the exit duration token (short4, 200ms). The exit is held half way (see `holdExit`): the bar
 * is still mounted and inert, then it is released and gone, leaving the empty live region.
 */
export const ExitMotion: Story = {
  render: () => <ClearsOnClose />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const hold = holdExit(Animated);
    try {
      (await canvas.findByRole('button', {name: 'Close'})).click();
      await step('it runs the short4 exit and stays mounted and inert while it leaves', async () => {
        await waitFor(() => expect(hold.exits).toHaveLength(1));
        await expect(hold.exits[0]!.duration).toBe(200);
        await expect(canvas.getByText('Conversation archived')).toBeInTheDocument();
        await expect(getComputedStyle(canvas.getByRole('status')).pointerEvents).toBe('none');
      });
    } finally {
      hold.release();
      hold.restore();
    }
    await step('then it is gone, leaving the empty live region', async () => {
      await waitFor(() => expect(canvas.queryByText('Conversation archived')).toBeNull());
      await expect(canvas.getByRole('status')).toBeInTheDocument();
    });
  },
};

/* #232: the close affordance is the Material Symbol `close`, like Banner and Chip, not a typed "×". */
export const CloseIsMaterialSymbol: Story = {
  args: {showClose: true, onDismiss: () => {}},
  play: async ({canvasElement}) => {
    const close = within(canvasElement).getByRole('button', {name: 'Close'});
    await expect(close.textContent).not.toContain('×');
    await expect(close.textContent).toContain('close');
  },
};
