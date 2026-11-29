import React from 'react';
import {View, StyleSheet} from '../../rn.jsx';

/**
 * Connected buttons that read as one control (M3 Expressive).
 *
 * The group only handles spacing and the connected shape; the buttons inside are the ordinary
 * Button. On the web the connected look came from a flex row with a small gap and squared inner
 * corners via `:first-child`/`:last-child`. RN cannot select children positionally, so if you want
 * squared inner corners pass a `style` per button at the call site — this component owns only the row
 * and the gap, which is the part that cannot be got wrong.
 */
export interface ButtonGroupProps {
  connected?: boolean;
  children?: React.ReactNode;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignSelf: 'flex-start'},
});

export function ButtonGroup({connected = false, children, style}: ButtonGroupProps) {
  return <View style={[styles.row, {gap: connected ? 2 : 8}, style]}>{children}</View>;
}
