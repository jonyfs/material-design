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
};

export const GroupItemContext = React.createContext<GroupItem | null>(null);

/** For what a surface (a dialog, a sheet, a rich tooltip) is given to show: opened from inside a group item it is not part of the
 * row, so its buttons must not take the group's size and corners. */
export function outsideGroup(node: React.ReactNode): React.ReactNode {
  return node && typeof node === 'object' ? React.createElement(GroupItemContext.Provider, {value: null}, node) : node;
}
