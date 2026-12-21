import React from 'react';
import {View, StyleSheet} from '../../rn';
import type {LayoutChangeEvent} from '../../rn';
import {lineStarts} from '../buttons/buttonShape';
import type {ButtonSize} from '../buttons/buttonSizes';
import {GroupItemContext} from '../buttons/groupItem';

/**
 * Buttons that belong together (M3 Expressive): a row with an 8dp gap, or with `connected` one control with a 2dp gap,
 * full outer corners and small inner ones. The outer corners follow the reading direction, and when the row does not
 * fit it wraps and each line gets its own. A selected ToggleButton in a connected group is full on every corner.
 *
 * RN cannot select children by position, so the group counts them: arrays and fragments are flattened, and null or
 * false children do not count. It reaches Button and ToggleButton; anything else in the row keeps its own shape and size.
 *
 * It holds no selection. The caller sets `variant` or `selected` on the buttons.
 */
export interface ButtonGroupProps {
  connected?: boolean;
  /** For every button in the group that names no `size` of its own. */
  size?: ButtonSize;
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

/** The top edge of an item. The web reports a layout only when a size changes, so there the element is read again. */
type Measured = {y: number; el: {offsetTop?: number} | null};
const topOf = (m: Measured | undefined) => m && (m.el?.offsetTop ?? m.y);

export function ButtonGroup({connected = false, size, children, style}: ButtonGroupProps) {
  const items = itemsOf(children);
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
    <View style={[styles.row, connected ? styles.connected : null, style]} {...(connected ? {onLayout: settle} : {})}>
      {items.map(({key, node}, i) => (
        <GroupItemContext.Provider
          key={key}
          value={{
            size,
            joined: connected ? {start: starts.includes(i), end: i === items.length - 1 || starts.includes(i + 1)} : null,
            ...(connected ? {onLayout: onItemLayout(key)} : {}),
          }}>
          {node}
        </GroupItemContext.Provider>
      ))}
    </View>
  );
}
