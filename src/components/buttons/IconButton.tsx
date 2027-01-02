import React from 'react';
import {Pressable, View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {outlineStyles} from '../outlineTone.js';
import {BUTTON_SIZES, iconButtonCap} from './buttonSizes';
import type {ButtonSize} from './buttonSizes';

/**
 * A single-icon action in a 40dp container, with an optional selected state.
 *
 * The 40dp container is the VISUAL size; the touch target must be 48dp, and RN does not give you
 * that for free the way a padded web button does. `hitSlop` extends the touchable area past the
 * visual bounds without changing layout — leaving it out is the most common accessibility failure
 * in an RN port, because the button looks right and simply misses presses.
 *
 * No `overflow: 'hidden'` here on purpose: the state layer carries its own radius, and on iOS
 * `overflow: 'hidden'` cancels `shadow*` on the same View.
 */
export interface IconButtonProps {
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  /**
   * The glyph. A colour set on it is kept while the button is unselected and enabled; otherwise the
   * variant tint fills it in. Selected swaps the container, so there the icon's own colour is ignored:
   * a toggle that wants a custom selected colour sets it on `selectedIcon`.
   */
  icon?: React.ReactNode;
  /** The glyph shown when `selected`. A colour set on it is kept while selected and enabled. */
  selectedIcon?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
  /** Whether what this button opens is open: `aria-expanded` on the web. Leave it out on a button that opens nothing. */
  expanded?: boolean;
  /** What the button opens: `aria-haspopup` on the web. A device has no equivalent. */
  hasPopup?: 'menu' | 'listbox' | 'dialog';
  /** A size name (32, 40, 56, 96 or 136dp, with 20, 24, 24, 32 or 40dp icons) or any number of dp. 40 by default. */
  size?: number | ButtonSize;
  onPress?: () => void;
  accessibilityLabel: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
}

/* react-native-web adds `hovered` and `focused` to Pressable's render state; RN's own type declares
   only `pressed`. Optional, because on device they never arrive. */
type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};
/* The icon node is cloned with `color` and `size`, so it is read as an element that takes both. */
type IconElement = React.ReactElement<{color?: string; size?: number}>;

/* M3's icon button icons. The containers are Button's heights, but its icons are smaller up to `m`. */
const ICON_SIZES: Record<ButtonSize, number> = {xs: 20, s: 24, m: 24, l: 32, xl: 40};

const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center'},
});

export function IconButton({
  variant = 'standard', icon, selectedIcon, selected = false, disabled = false, expanded, hasPopup,
  size: sizeProp = 40, onPress, accessibilityLabel, style, ...rest
}: IconButtonProps) {
  const {colors, shape, state} = useTheme();
  const radius = shape.full;
  /* A number keeps its own glyph ratio; a token takes Button's height and the icon button's icon. */
  const token = typeof sizeProp === 'string' ? BUTTON_SIZES[sizeProp] : undefined;
  const size = token?.height ?? (typeof sizeProp === 'number' ? sizeProp : 40);
  const iconSize = typeof sizeProp === 'string' && token ? ICON_SIZES[sizeProp] : Math.round(size * 0.6);

  /* Each variant resolves its own selected/unselected pair. The earlier version folded a
     `selected || variant === 'filled'` test into the filled entry, which made the unselected branch
     unreachable — an unselected filled icon button rendered as though it were selected. */
  /* Declared rather than inferred: only the unselected outlined skin carries `border`, and the
     inferred union does not let `skin.border` be read on the others. */
  type Skin = {container: string; content: string; border?: string};
  const skins: Record<NonNullable<IconButtonProps['variant']>, Skin> = {
    standard: selected
      ? {container: 'transparent', content: colors.primary}
      : {container: 'transparent', content: colors.onSurfaceVariant},
    filled: selected
      ? {container: colors.primary, content: colors.onPrimary}
      : {container: colors.surfaceContainerHighest, content: colors.primary},
    tonal: selected
      ? {container: colors.secondary, content: colors.onSecondary}
      : {container: colors.secondaryContainer, content: colors.onSecondaryContainer},
    outlined: selected
      ? {container: colors.inverseSurface, content: colors.inverseOnSurface}
      : {container: 'transparent', content: colors.onSurfaceVariant, border: colors.outline},
  };
  const skin = skins[variant] || skins.standard;
  /* 4dp each side horizontally from 40dp up: icon buttons sit 8dp apart, so each takes half the gap and none steals. */
  const slop = useSlop(size, size, iconButtonCap(size));
  const hasContainer = skin.container !== 'transparent';

  const glyph = selected && selectedIcon ? selectedIcon : icon;
  /* `??`, as in Button: the variant tint fills in a colour the caller left out and never overwrites
     one the caller set. Two exceptions. Disabled: M3 disables content as on-surface at 38% (#210),
     whatever colour it had, and the wrapper below supplies the 38%. Selected without a `selectedIcon`:
     the container changes under the same icon, so a colour picked for the unselected container (say
     primary on surfaceContainerHighest) would vanish on the selected one (primary on primary). */
  const callerColor = !selected || selectedIcon ? (glyph as IconElement | undefined)?.props?.color : undefined;
  /* One resolved colour for the glyph and the state layer, so hovering a caller-coloured icon tints in its hue. */
  const content = callerColor ?? skin.content;
  const tinted = React.isValidElement(glyph)
    ? React.cloneElement(glyph as IconElement, {
        color: disabled ? colors.onSurface : content,
        size: (glyph as IconElement).props.size ?? iconSize,
      })
    : glyph;

  const outline = skin.border
    ? outlineStyles({disabled, border: skin.border, radius, onSurface: colors.onSurface, disabledContainer: state.disabledContainer})
    : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || rest['aria-label']}
      accessibilityState={{disabled, selected, ...(expanded !== undefined ? {expanded} : null)}}
      /* react-native-web drops accessibilityState. A toggle (one with a selected icon, or on now) publishes aria-pressed. */
      {...webProps(webAria({pressed: selectedIcon || selected ? selected : undefined, disabled: disabled || undefined, expanded, haspopup: hasPopup}))}
      {...rest}
      /* 40dp visual, 48dp touch, more at large text. RN does not pad the target for you. The web `TouchTarget` below
         draws the same slop. */
      hitSlop={disabled ? undefined : slop}
      style={({pressed}) => [
        styles.root,
        {
          width: size, height: size, borderRadius: radius,
          backgroundColor: disabled ? 'transparent' : skin.container,
        },
        outline ? outline.root : null,
        style,
      ]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          {disabled && hasContainer ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {backgroundColor: colors.onSurface, opacity: state.disabledContainer, borderRadius: radius},
              ]}
            />
          ) : null}
          {outline?.layer ? <View pointerEvents="none" style={outline.layer} /> : null}
          {!disabled ? <TouchTarget slop={slop} border={outline?.width ?? 0} /> : null}
          {!disabled ? (
            <StateLayer color={content} radius={radius} pressed={pressed} hovered={hovered} focused={focused} />
          ) : null}
          <View style={{opacity: disabled ? state.disabledContent : 1}}>{tinted}</View>
        </>
      )}
    </Pressable>
  );
}
