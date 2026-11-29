/**
 * The blur seam, the third dependency boundary after `rn` and `svg`.
 *
 * Only GlassSurface needs it. `backdrop-filter` has no React Native equivalent, so a translucent
 * panel that blurs what is behind it needs a native view (`expo-blur` on Expo,
 * `@react-native-community/blur` on bare React Native).
 *
 * The default here is NOT a blur on device: it is a plain translucent View. On the web it adds a
 * real CSS `backdrop-filter`. `hasNativeBlur` is false. GlassSurface does not branch on it: it floors
 * its tint opacity for contrast at every intensity (see `glass.js`). To use a native blur, replace
 * `BlurView` and `hasNativeBlur` below with the library of your choice.
 */

import React from 'react';
import {View, Platform} from './rn';

/** True when a real native blur view is available. GlassSurface reads this to decide its tint. */
export const hasNativeBlur = false;

type BlurProps = React.ComponentProps<typeof View> & {intensity?: number; tint?: string};

export const BlurView = React.forwardRef<React.ComponentRef<typeof View>, BlurProps>(function BlurFallback(
  {intensity = 50, tint: _tint, style, children, ...rest},
  ref,
) {
  const web = Platform.OS === 'web';
  const webBlur = web
    ? ({backdropFilter: `blur(${Math.round(intensity / 2)}px) saturate(150%)`, WebkitBackdropFilter: `blur(${Math.round(intensity / 2)}px) saturate(150%)`} as object)
    : null;
  return (
    <View ref={ref} style={[style, webBlur]} {...rest}>
      {children}
    </View>
  );
});

export default BlurView;
