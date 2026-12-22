import React from 'react';
import {expect, waitFor, within} from 'storybook/test';
import {View} from '../rn';
import {Button} from '../components/buttons/Button';
import {Dialog} from '../components/collections/Dialog';
import {accessibilityEscape} from './accessibilityEscape';
import {pressHardwareBack} from './hardwareBack';

/** An open dialog with a button that opens `children(open, close)`: a menu, or another surface that back closes on its own. */
export function InDialog({children}: {children: (open: boolean, close: () => void) => React.ReactNode}) {
  const [dialog, setDialog] = React.useState(true);
  const [inner, setInner] = React.useState(false);
  return (
    <View style={{minHeight: 480}}>
      <Dialog open={dialog} onDismiss={() => setDialog(false)} headline="Edit post">
        <View style={{gap: 8, minHeight: 240}}>
          <Button onPress={() => setInner(true)}>Open inner</Button>
          {children(inner, () => setInner(false))}
        </View>
      </Dialog>
    </View>
  );
}

/** Back closes the surface with `role` and leaves the dialog open; the next press closes the dialog. Needs `beforeEach: withHardwareBack`. */
export async function expectBackClosesInnerFirst(canvasElement: HTMLElement, inner: {role: string; name: string}) {
  const canvas = within(canvasElement);
  (await canvas.findByRole('button', {name: 'Open inner'})).click();
  await canvas.findByRole(inner.role, {name: inner.name});
  await expect(pressHardwareBack()).toBe(true);
  await waitFor(() => expect(canvas.queryByRole(inner.role, {name: inner.name, hidden: true})).toBeNull());
  await expect(canvas.getByRole('dialog', {name: 'Edit post'})).toBeInTheDocument();
  await expect(pressHardwareBack()).toBe(true);
  await waitFor(() => expect(canvas.queryByRole('dialog', {name: 'Edit post', hidden: true})).toBeNull());
}

/** VoiceOver's escape gesture (a two-finger scrub) closes the surface with `role` and leaves the dialog open. */
export async function expectEscapeGestureCloses(canvasElement: HTMLElement, inner: {role: string; name: string}) {
  const canvas = within(canvasElement);
  (await canvas.findByRole('button', {name: 'Open inner'})).click();
  await expect(accessibilityEscape(await canvas.findByRole(inner.role, {name: inner.name}))).toBe(true);
  await waitFor(() => expect(canvas.queryByRole(inner.role, {name: inner.name, hidden: true})).toBeNull());
  await expect(canvas.getByRole('dialog', {name: 'Edit post'})).toBeInTheDocument();
}
