import React from 'react';
import {View, Platform} from '../rn';
import {webProps, webStyle} from '../webStyle';
import type {Slop} from './targetSlop';

/**
 * The extended touch target on the web. `hitSlop` is honoured on device but react-native-web ignores
 * it, so a 40dp button was a 40dp target there. This draws an invisible, absolutely positioned child
 * that reaches `slop` past the pressable's edge: presses on it count as presses on the pressable,
 * and it takes no space, so layout does not move. On device it renders nothing (hitSlop does the job).
 */
export function TouchTarget({slop}: {slop: Slop | undefined}) {
  if (Platform.OS !== 'web' || !slop) return null;
  return (
    <View
      {...webProps({'aria-hidden': true, dataSet: {mdTouchTarget: ''}})}
      style={webStyle({position: 'absolute', top: -slop.top, bottom: -slop.bottom, left: -slop.left, right: -slop.right})}
    />
  );
}
