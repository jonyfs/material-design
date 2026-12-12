import React from 'react';
import {Pressable, StyleSheet} from '../../rn';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {webAria} from '../webAria';
import {webProps} from '../../webStyle';

export interface StatePressableProps {
  children?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link' | 'tab' | 'menuitem';
  /** Colour of the state layer (hover, press and focus ring). */
  color: string;
  /** Corner radius of the state layer and the focus ring. */
  radius?: number;
  style?: object;
}

/**
 * A pressable surface with the Material state layer and focus ring. Apps use this instead of importing
 * the internal StateLayer, so hover, press and keyboard focus look the same everywhere.
 */
export function StatePressable({children, onPress, disabled = false, accessibilityLabel, accessibilityRole = 'button', color, radius = 0, style}: StatePressableProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{disabled}}
      {...webProps(webAria({disabled: disabled || undefined}))}
      style={[styles.root, style]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          <StateLayer color={color} radius={radius} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
          {children}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({root: {position: 'relative'}});
