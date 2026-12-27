import React from 'react';
import {View, StyleSheet, useRovingFocus} from '../../rn';
import type {AccessibilityRole, LayoutChangeEvent, Role} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
import {segmentSemantics} from '../navigation/segmentSemantics';
import {lineStarts} from '../buttons/buttonShape';
import type {ButtonSize} from '../buttons/buttonSizes';
import {GroupItemContext} from '../buttons/groupItem';
import type {RegisteredChoice} from '../buttons/groupItem';

/**
 * Buttons that belong together (M3 Expressive): a row with an 8dp gap, or with `connected` one control with a 2dp gap,
 * full outer corners and small inner ones. The outer corners follow the reading direction, and when the row does not
 * fit it wraps and each line gets its own. A selected ToggleButton in a connected group is full on every corner.
 *
 * RN cannot select children by position, so the group counts them: arrays and fragments are flattened, and null or
 * false children do not count. It reaches Button and ToggleButton; anything else in the row keeps its own shape and size.
 *
 * Without `selectionMode` it holds no selection: the caller sets `variant` or `selected` on the buttons. With it, the
 * group owns the selection of every ToggleButton that has a `value` (their own `selected` and `onChange` are not read).
 * `single` is a radio group with one Tab stop, where the arrow keys move and select; `multiple` is a group of
 * checkboxes. Both are controlled, as SegmentedButton is: pass `selected` and update it from `onChange`. Such a button
 * may sit inside a wrapper or a component of your own; anything that is not a ToggleButton takes no part.
 */
export interface ButtonGroupProps {
  connected?: boolean;
  /** For every button in the group that names no `size` of its own. */
  size?: ButtonSize;
  /** Makes the ToggleButtons with a `value` one choice: one of them (`single`) or any number (`multiple`). */
  selectionMode?: 'single' | 'multiple';
  /** The `value`s that are on. */
  selected?: string[];
  onChange?: (selected: string[]) => void;
  /** Accessible name of the group, read when `selectionMode` is set. */
  accessibilityLabel?: string;
  children?: React.ReactNode;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'flex-start', maxWidth: '100%', gap: 8},
  /* Lines stay 8dp apart: 2dp would put their 48dp targets over each other. */
  connected: {columnGap: 2, rowGap: 8},
});

/** The children that render something, with fragments opened up. Keys stay unique, so state survives a reorder. */
function itemsOf(children: React.ReactNode, prefix = ''): {key: string; node: React.ReactNode}[] {
  return React.Children.toArray(children).flatMap((node, i) => {
    const key = `${prefix}${React.isValidElement(node) ? node.key : i}`;
    return React.isValidElement<{children?: React.ReactNode}>(node) && node.type === React.Fragment
      ? itemsOf(node.props.children, `${key}/`)
      : [{key, node}];
  });
}

type Choice = {id?: string; value: string; disabled: boolean};

/** All that server HTML has to go by, since nothing registers there: the `value` of an item, or of its wrapper's only
    child. It keeps the one Tab stop until the toggles register. */
function choiceOf(node: React.ReactNode): Choice | null {
  if (!React.isValidElement<{value?: unknown; disabled?: boolean; children?: React.ReactNode}>(node)) return null;
  const {value, disabled, children} = node.props;
  return typeof value === 'string' ? {value, disabled: !!disabled} : choiceOf(children);
}

/** The top edge of an item. The web reports a layout only when a size changes, so there the element is read again. */
type Measured = {y: number; el: {offsetTop?: number} | null};
const topOf = (m: Measured | undefined) => m && (m.el?.offsetTop ?? m.y);

export function ButtonGroup({
  connected = false, size, selectionMode, selected = [], onChange, accessibilityLabel, children, style,
}: ButtonGroupProps) {
  const items = itemsOf(children);
  const multiple = selectionMode === 'multiple';
  /* The ToggleButtons with a `value` say so themselves. The order is that of the group's children, not of registration,
     so one that appears later is still where it is drawn; several inside one child keep the order they mounted in. */
  const [registered, setRegistered] = React.useState<ReadonlyMap<string, RegisteredChoice>>(() => new Map());
  const register = React.useCallback((id: string, choice: RegisteredChoice | null) => {
    setRegistered((was) => {
      const old = was.get(id);
      if (old?.item === choice?.item && old?.value === choice?.value && old?.disabled === choice?.disabled) return was;
      const next = new Map(was);
      if (choice) next.set(id, choice);
      else next.delete(id);
      return next;
    });
  }, []);
  const all = [...registered];
  const choices: Choice[] = !selectionMode ? []
    : all.length ? items.flatMap(({key}) => all.flatMap(([id, c]) => (c.item === key ? [{id, ...c}] : [])))
    : items.flatMap(({node}) => choiceOf(node) ?? []);
  const toggle = (value: string) => {
    if (!multiple) onChange?.([value]);
    else onChange?.(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };
  const checkedAt = choices.findIndex((c) => !c.disabled && selected.includes(c.value));
  const roving = useRovingFocus(choices.length, {
    active: checkedAt >= 0 ? checkedAt : choices.findIndex((c) => !c.disabled),
    isDisabled: (i) => !!choices[i]?.disabled,
    onMove: (i) => { const c = choices[i]; if (c && !c.disabled) toggle(c.value); },
  });
  const choose = (id: string, value: string) => {
    const i = choices.findIndex((c) => (c.id === undefined ? c.value === value : c.id === id));
    const checked = selected.includes(value);
    const move = multiple || i < 0 ? null : roving(i);
    const space = spaceKeyHandler(() => toggle(value));
    return {
      checked,
      role: segmentSemantics(multiple, checked).role,
      press: () => toggle(value),
      focusProps: {...move, onKeyDown: (e: any) => { space(e); move?.onKeyDown(e); }},
    };
  };
  const groupRole = selectionMode ? (multiple ? 'group' : 'radiogroup') : undefined;
  const measured = React.useRef(new Map<string, Measured>()).current;
  const [starts, setStarts] = React.useState([0]);
  const settle = () => {
    const next = lineStarts(items.map(({key}) => topOf(measured.get(key))));
    setStarts((was) => (was.join() === next.join() ? was : next));
  };
  // A button that comes or goes can move the others to another line without resizing any of them.
  const keys = items.map((item) => item.key).join();
  React.useEffect(settle, [keys]);
  const onItemLayout = (key: string) => (e: LayoutChangeEvent) => {
    const el = (e.nativeEvent as {target?: unknown}).target;
    measured.set(key, {y: e.nativeEvent.layout.y, el: el && typeof el === 'object' ? el : null});
    settle();
  };
  return (
    <View
      style={[styles.row, connected ? styles.connected : null, style]}
      {...(connected ? {onLayout: settle} : {})}
      {...(groupRole ? {
        /* 'group' is a `role` only: it is not one of the native accessibility roles. */
        role: groupRole as Role, ...(multiple ? null : {accessibilityRole: 'radiogroup' as AccessibilityRole}),
        accessibilityLabel, 'aria-label': accessibilityLabel,
      } : {})}>
      {items.map(({key, node}, i) => (
        <GroupItemContext.Provider
          key={key}
          value={{
            size,
            joined: connected ? {start: starts.includes(i), end: i === items.length - 1 || starts.includes(i + 1)} : null,
            ...(connected ? {onLayout: onItemLayout(key)} : {}),
            ...(selectionMode ? {choose, register, item: key} : {}),
          }}>
          {node}
        </GroupItemContext.Provider>
      ))}
    </View>
  );
}
