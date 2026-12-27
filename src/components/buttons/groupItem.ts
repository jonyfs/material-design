import React from 'react';
import type {LayoutChangeEvent} from '../../rn';
import type {ButtonSize} from './buttonSizes';

/** What a ButtonGroup tells one of its buttons. A button reads it from context, so one inside a wrapper gets it too. */
export type GroupItem = {
  /** The group's size, for a button that names none. */
  size: ButtonSize | undefined;
  /** In a connected group: whether this button is the first or the last of its line. */
  joined: {start: boolean; end: boolean} | null;
  onLayout?: (e: LayoutChangeEvent) => void;
  /** In a group with a `selectionMode`: what the button with this `value` shows and does. */
  choose?: (id: string, value: string) => GroupChoice;
  /** With `choose`: which child of the group this is, and how a button in it says it is one of the choices. */
  item?: string;
  register?: (id: string, choice: RegisteredChoice | null) => void;
};

export type RegisteredChoice = {item: string; value: string; disabled: boolean};

export type GroupChoice = {
  checked: boolean;
  role: 'radio' | 'checkbox';
  press: () => void;
  /** Web keyboard: Space, and in single selection the one Tab stop and the arrow keys. */
  focusProps: object;
};

export const GroupItemContext = React.createContext<GroupItem | null>(null);

/** For what a surface (a dialog, a sheet, a rich tooltip) is given to show: opened from inside a group item it is not part of the
 * row, so its buttons must not take the group's size and corners. */
export function outsideGroup(node: React.ReactNode): React.ReactNode {
  return node && typeof node === 'object' ? React.createElement(GroupItemContext.Provider, {value: null}, node) : node;
}
