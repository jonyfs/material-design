import React from 'react';
import {View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {Button} from '../buttons/Button';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';

/**
 * Split button (M3 Expressive) — a primary action joined to a trailing chevron that opens more. The
 * two halves are separate pressables sharing one silhouette: full outer corners, small inner ones.
 * That inner-corner squaring is set per half here (RN has no positional selectors), and the trailing
 * half's chevron rotates when open.
 *
 * The menu itself is the caller's — this renders the two-part trigger and calls onToggle; wire a Menu
 * below it in your layout (RN has no portal in the base library).
 */
export interface SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  open?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
  /** Accessible name of the trailing half. */
  moreLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: 2, alignSelf: 'flex-start'},
});

export function SplitButton({label, icon, variant = 'filled', open = false, disabled = false, onPress, onToggle, moreLabel = 'More actions', style}: SplitButtonProps) {
  const {colors, shape} = useTheme();
  return (
    <View style={[styles.row, style]}>
      <Button
        variant={variant}
        icon={icon}
        disabled={disabled}
        onPress={onPress}
        style={{borderTopEndRadius: shape.small, borderBottomEndRadius: shape.small}}>
        {label}
      </Button>
      <IconButton
        variant={variant === 'filled' ? 'filled' : variant === 'tonal' ? 'tonal' : 'standard'}
        icon={<Icon name={open ? 'arrow_drop_up' : 'arrow_drop_down'} />}
        disabled={disabled}
        {...(onToggle ? {onPress: onToggle} : {})}
        accessibilityLabel={moreLabel}
        {...webProps(webAria({haspopup: 'menu', expanded: open}))}
        size={56}
        style={{borderTopStartRadius: shape.small, borderBottomStartRadius: shape.small}}
      />
    </View>
  );
}
