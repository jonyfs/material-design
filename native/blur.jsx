/**
 * The blur seam — the third and last dependency boundary, after rn.jsx and svg.jsx.
 *
 * Exactly one component needs it: GlassSurface. `backdrop-filter` has no React Native equivalent at
 * all — not a hard one, none — so a translucent panel that blurs what is behind it requires a native
 * view: `expo-blur` on Expo, `@react-native-community/blur` on bare RN.
 *
 * In your app, replace this file with whichever you have:
 *
 *     export {BlurView} from 'expo-blur';
 *     // or
 *     export {BlurView} from '@react-native-community/blur';
 *
 * ── The fallback is NOT a blur, and that is deliberate ─────────────────────────
 * Without the dependency this exports a plain translucent View. On the web preview the fallback adds
 * a real CSS `backdrop-filter`, because the DOM has one; on device it is flat translucency.
 *
 * That difference is reported rather than hidden: `hasNativeBlur` is false, and GlassSurface raises
 * its tint opacity when it is. A translucent panel with no blur over a busy backdrop is unreadable —
 * the blur is what separates foreground text from background detail — so compensating with opacity is
 * the difference between "less pretty" and "cannot read the label".
 */

import React from 'react';
import {View, Platform, StyleSheet} from './rn.jsx';

const runtime =
  (typeof globalThis !== 'undefined' && (globalThis.ExpoBlur || globalThis.RNCBlur)) || null;

/** True when a real native blur view is available. GlassSurface reads this to decide its tint. */
export const hasNativeBlur = !!runtime;

const Fallback = React.forwardRef(function BlurFallback({intensity = 50, tint, style, children, ...rest}, ref) {
  /* The DOM has backdrop-filter, so the preview shows the real effect. On device this branch is a
     plain translucent View — see the note above on why that is stated rather than papered over. */
  const web = Platform.OS === 'web';
  return (
    <View
      ref={ref}
      style={[
        style,
        web ? {backdropFilter: `blur(${Math.round(intensity / 2)}px) saturate(150%)`} : null,
      ]}
      {...rest}>
      {children}
    </View>
  );
});

export const BlurView = runtime?.BlurView || Fallback;

export default BlurView;
