import React from 'react';
import {View, Text, Pressable, StyleSheet, useWindowDimensions} from '../../rn';
import type {ViewProps} from '../../rn';
import {hintProps, useHintRef} from '../a11yProps';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {Icon} from '../core/Icon';
import {webAria} from '../webAria';
import {webProps} from '../../webStyle';
import {passesTwoLines} from './listAlign';

/**
 * List and ListItem — a vertical run of rows, each with a leading slot, headline + optional
 * supporting text, and a trailing slot.
 *
 * Row height follows line count (56dp one-line, 72dp two-line, 88dp three-line), the slots sit centred beside one or two
 * lines and at the top beside more, and the supporting text is clamped
 * with numberOfLines rather than CSS ellipsis, because RN has no text-overflow. A row with onPress
 * becomes a Pressable with a state layer; without, it is a plain View — a list of static rows should
 * not look tappable.
 *
 * `disabled` follows Button: the root is not faded, the text and each slot are, once each. A slot whose own `disabled` is
 * set draws its own disabled tones and is left alone.
 */
export interface ListProps extends Omit<ViewProps, 'style' | 'children'> { children?: React.ReactNode; style?: object; }
export interface ListItemProps extends Omit<ViewProps, 'style' | 'children'> {
  headline: string;
  /** Short text above the headline, for a category or a status. */
  overline?: string;
  supporting?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Fades the content and turns `onPress` off. */
  disabled?: boolean;
  /**
   * The row is the chosen one of its list. Give it to every row that can be chosen, `false` included. Assistive technology
   * hears it as pressed on a pressable row, as current on a static one, and as selected when `role` is one that takes it
   * (`option`, `row`, `gridcell`, `tab`, `treeitem`). The fill alone is faint, so add a mark such as a trailing check.
   */
  selected?: boolean;
  /** Accessible name of the row. Without it the row is named by its content. */
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the row does. Written as `aria-description` on the web. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Any other accessibility or test prop (`testID`, `aria-*`) is forwarded to the row. */
  style?: object;
}

const styles = StyleSheet.create({
  list: {alignSelf: 'stretch'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8},
  top: {alignItems: 'flex-start', paddingVertical: 12},
  text: {flex: 1, minWidth: 0},
});

/* The roles that take `aria-selected`; a button takes `aria-pressed`. */
const SELECTABLE = ['option', 'row', 'gridcell', 'tab', 'treeitem'];

export function List({children, style, ...rest}: ListProps) {
  const {colors} = useTheme();
  return <View {...rest} style={[styles.list, {backgroundColor: colors.surface}, style]}>{children}</View>;
}

export function ListItem({headline, overline, supporting, leading, trailing, onPress, disabled = false, selected, accessibilityLabel, accessibilityHint, 'aria-description': ariaDescription, style, ...rest}: ListItemProps) {
  const {colors, typescale, state} = useTheme();
  const {fontScale} = useWindowDimensions();
  const hintText = accessibilityHint || ariaDescription;
  const hintRef = useHintRef(hintText);
  /* Before paint on the web, so a long row does not show its slots centred first; `onLayout` follows a new width. */
  const text = React.useRef<any>(null);
  const [tall, setTall] = React.useState(false);
  const fit = (height: number) => setTall(passesTwoLines(height, typescale.bodyLarge.lineHeight, fontScale));
  React.useLayoutEffect(() => {
    if (typeof text.current?.offsetHeight === 'number') fit(text.current.offsetHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overline, headline, supporting, typescale, fontScale]);
  /* Without a label the row is named by its content (overline, headline, supporting text, then the trailing slot). */
  const custom = accessibilityLabel ?? rest['aria-label'];
  const chosen = selected === undefined ? {}
    : SELECTABLE.includes(rest.role ?? '') ? {selected}
    : onPress ? {pressed: selected}
    : {current: selected};
  const a11y = {
    ...webProps(webAria({...chosen, disabled: disabled || undefined})),
    ...rest,
    accessibilityState: {...rest.accessibilityState, ...(selected === undefined ? null : {selected}), ...(disabled ? {disabled} : null)},
    ...hintProps(hintText),
    ref: hintRef,
  };
  const faded = disabled ? {opacity: state.disabledContent} : null;
  const ink = disabled ? colors.onSurface : selected ? colors.onSecondaryContainer : undefined;
  const slot = (node: React.ReactNode) => {
    /* Only an Icon is tinted: another node (a Switch, a Text) keeps its own colours. Colour only, not `tintIcon`: that
       also fills in a size, and an icon must not grow when its row is selected. */
    const tinted = ink && React.isValidElement<{color?: string}>(node) && node.type === Icon && node.props.color === undefined
      ? React.cloneElement(node, {color: ink}) : node;
    if (!disabled || node == null || typeof node === 'boolean') return tinted;
    return React.isValidElement<{disabled?: boolean}>(node) && node.props.disabled ? node : <View style={faded}>{tinted}</View>;
  };
  const quiet = {color: ink ?? colors.onSurfaceVariant};
  const body = (
    <>
      {slot(leading)}
      <View ref={text} onLayout={(e) => fit(e.nativeEvent.layout.height)} style={[styles.text, faded]}>
        {overline ? <Text style={[typescale.labelSmall, quiet]} numberOfLines={1}>{overline}</Text> : null}
        <Text style={[typescale.bodyLarge, {color: ink ?? colors.onSurface}]} numberOfLines={2}>{headline}</Text>
        {supporting ? <Text style={[typescale.bodyMedium, quiet]} numberOfLines={3}>{supporting}</Text> : null}
      </View>
      {slot(trailing)}
    </>
  );
  const rowStyle = [
    styles.item,
    overline && supporting ? {minHeight: 88} : overline || supporting ? {minHeight: 72} : null,
    tall ? styles.top : null,
    selected && !disabled ? {backgroundColor: colors.secondaryContainer} : null,
    style,
  ];
  /* A disabled container is its own 12% layer beside the content, as on a Button: fading the row would fade the text twice. */
  const container = selected && disabled
    ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, {backgroundColor: colors.onSurface, opacity: state.disabledContainer}]} />
    : null;
  if (!onPress) return <View {...a11y} accessibilityLabel={custom} style={rowStyle}>{container}{body}</View>;
  return (
    <Pressable
      {...a11y}
      accessibilityLabel={custom}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={rowStyle}>
      {({pressed, hovered, focused}: PressState) => (<>
      {container}
      {disabled ? null : <StateLayer color={selected ? colors.onSecondaryContainer : colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />}
      {body}
      </>)}
    </Pressable>
  );
}
