import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {Pressable, Text, View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {textFace} from '../../theme/typeface.js';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';
import {isDev} from '../../isDev.js';
import {outlineStyles} from '../outlineTone.js';
import {missingName} from '../buttons/accessibleName.js';
import {BUTTON_SIZES} from '../buttons/buttonSizes';
import {GroupItemContext} from '../buttons/groupItem';
import {useButtonShape} from '../buttons/useButtonShape';

/**
 * Toggle button — selection carried by SHAPE as much as by colour (M3 Expressive): unselected it
 * wears the full radius, selected it morphs to the square corner of its size (12dp for xs and s, 16dp for
 * m, 28dp for l and xl), and `shape="square"` swaps the two. The shape change is the point —
 * it is legible without relying on colour, which is why it survives greyscale and colour-blindness.
 *
 * The change runs on Button's spring, and so does the press (`useButtonShape`); reduced motion makes both jump.
 * Variants mirror Button and the sizes are Button's own table.
 *
 * Disabled follows Button too: a 12% container layer and 38% content as siblings, never a faded root (#210).
 */
export interface ToggleButtonProps {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  selected?: boolean;
  variant?: 'filled' | 'elevated' | 'tonal' | 'outlined';
  /** `m` by default, or the size of the ButtonGroup around it. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** The corner while unselected; selected takes the other one. */
  shape?: 'round' | 'square';
  disabled?: boolean;
  onChange?: (selected: boolean) => void;
  /** Names the button to a ButtonGroup with a `selectionMode`, which then owns `selected`. */
  value?: string;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  /* As Button: never wider than the container, so a long label wraps inside the pill. */
  root: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', maxWidth: '100%', minWidth: 0},
  content: {flexDirection: 'row', alignItems: 'center', flexShrink: 1, minWidth: 0},
  label: {textAlign: 'center', flexShrink: 1, minWidth: 0},
});

export function ToggleButton({
  children, icon, selected: ownSelected = false, variant = 'filled', size, shape = 'round', disabled = false,
  onChange, value, accessibilityLabel, style,
}: ToggleButtonProps) {
  const theme = useTheme();
  const {colors, elevation, state} = theme;
  const group = React.useContext(GroupItemContext);
  const groupSize = group?.size;
  /* A group with a selection counts the toggles that register, wherever they are drawn inside it. Two effects: a change
     of `disabled` or `value` updates the entry where it is, and only unmounting takes it out. */
  const id = React.useId();
  const register = group?.register;
  const item = group?.item;
  React.useLayoutEffect(() => () => register?.(id, null), [register, id]);
  React.useLayoutEffect(() => {
    register?.(id, value === undefined || item === undefined ? null : {item, value, disabled});
  }, [register, id, item, value, disabled]);
  const choice = value === undefined ? undefined : group?.choose?.(id, value);
  const selected = choice ? choice.checked : ownSelected;
  const s = BUTTON_SIZES[size ?? groupSize ?? 'm'] || BUTTON_SIZES.m;
  const {radius, corners, box: shapeBox, handlers} = useButtonShape({spec: s, shape, selected, disabled, style});
  /* xs 32dp and s 40dp are visual sizes: reach 48dp vertically, as Button does; horizontal reach would steal a neighbour in a row. */
  const slop = useSlop(48, s.height);

  /* An icon-only toggle takes its name from accessibilityLabel alone. Warn once per mount in development, from an
     effect so a discarded or StrictMode render does not print, as Button does. */
  const warned = React.useRef(false);
  const unnamed = missingName({label: accessibilityLabel, children});
  React.useEffect(() => {
    if (warned.current || !unnamed || !isDev()) return;
    warned.current = true;
    console.warn('ToggleButton: pass accessibilityLabel (or a text label); an icon-only toggle has no accessible name.');
  }, [unnamed]);

  type Skin = {c: string; t: string; border?: string};
  const skins: Record<NonNullable<ToggleButtonProps['variant']>, Skin> = {
    filled: selected ? {c: colors.primary, t: colors.onPrimary} : {c: colors.surfaceContainer, t: colors.onSurfaceVariant},
    elevated: selected ? {c: colors.primary, t: colors.onPrimary} : {c: colors.surfaceContainerLow, t: colors.onSurfaceVariant},
    tonal: selected ? {c: colors.secondary, t: colors.onSecondary} : {c: colors.secondaryContainer, t: colors.onSecondaryContainer},
    outlined: selected ? {c: colors.inverseSurface, t: colors.inverseOnSurface} : {c: 'transparent', t: colors.onSurfaceVariant, border: colors.outline},
  };
  const skin = skins[variant] ?? skins.filled;

  /* The icon is tinted by cloning, the same way Button does it. RN has no colour inheritance, so an Icon
     passed in as a prop keeps its own default — `onSurfaceVariant` — no matter what the button is filled
     with. The label was already getting `skin.t` while the icon beside it was not, which is how a tonal
     toggle ended up with a #49454f glyph on a #625b71 container: 1.45:1, the icon effectively gone while
     its label read normally. */
  const tintedIcon = React.isValidElement(icon)
    ? React.cloneElement(icon as React.ReactElement<any>, {
        /* Disabled wins over a caller colour, as in Button. */
        color: disabled ? colors.onSurface : (icon as React.ReactElement<any>).props.color ?? skin.t,
        size: (icon as React.ReactElement<any>).props.size ?? s.icon,
      })
    : icon;

  /* The disabled outline layer is inset by the border width, so it reads one set on `style` as well. */
  const ownBorder = (StyleSheet.flatten(style as never) as {borderWidth?: number} | undefined)?.borderWidth;
  const outline = skin.border
    ? outlineStyles({disabled, border: skin.border, radius, onSurface: colors.onSurface, disabledContainer: state.disabledContainer, width: ownBorder ?? 1})
    : null;

  const box = [
    styles.root,
    {
      minHeight: s.height, paddingHorizontal: s.paddingHorizontal,
      paddingVertical: 4, // breathing room once a long label wraps to a second line, as in Button
      backgroundColor: disabled ? 'transparent' : skin.c,
    },
    shapeBox,
    outline ? outline.root : null,
    variant === 'elevated' && !disabled ? elevation.level1 : null,
    style,
  ];
  /* The touch target is placed inside the border, so its inset reads the resolved border width (the outline, or one
     set on `style`), as Button reads its outline width; a hard-coded 1 left a thicker outline short of 48dp. */
  const border = (StyleSheet.flatten(box as never) as {borderWidth?: number}).borderWidth ?? 0;

  return (
    <Pressable
      onPress={() => (choice ? choice.press() : onChange?.(!selected))}
      disabled={disabled}
      accessibilityRole={choice?.role ?? 'button'}
      accessibilityState={choice ? {checked: selected, disabled} : {selected, disabled}}
      {...webProps(webAria({pressed: choice ? undefined : selected, disabled: disabled || undefined}))}
      /* A radio or checkbox takes aria-checked, never aria-pressed. react-native-web emits neither from the state. */
      {...(choice ? {role: choice.role, 'aria-checked': selected} : null)}
      {...(choice && !disabled ? choice.focusProps : null)}
      accessibilityLabel={accessibilityLabel}
      hitSlop={disabled ? undefined : slop}
      {...handlers}
      style={box}>
      {({pressed, hovered, focused}: {pressed: boolean; hovered?: boolean; focused?: boolean}) => (
        <>
          {!disabled ? <TouchTarget slop={slop} border={border} /> : null}
          {disabled && skin.c !== 'transparent' ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, {backgroundColor: colors.onSurface, opacity: state.disabledContainer, borderRadius: radius}, corners]}
            />
          ) : null}
          {outline?.layer ? <View pointerEvents="none" style={[outline.layer, corners]} /> : null}
          {!disabled ? <StateLayer color={skin.t} radius={radius} pressed={pressed} hovered={hovered} focused={focused} corners={corners} /> : null}
          <View style={[styles.content, {gap: s.gap, opacity: disabled ? state.disabledContent : 1}]}>
            {tintedIcon}
            {children ? (
              <Text style={[styles.label, textFace(theme), theme.typescale[s.label], {color: disabled ? colors.onSurface : skin.t}]}>{children}</Text>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  );
}

export const ElevatedToggleButton = (p: ToggleButtonProps) => <ToggleButton {...p} variant="elevated" />;
export const TonalToggleButton = (p: ToggleButtonProps) => <ToggleButton {...p} variant="tonal" />;
export const OutlinedToggleButton = (p: ToggleButtonProps) => <ToggleButton {...p} variant="outlined" />;
