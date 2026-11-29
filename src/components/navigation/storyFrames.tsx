import React from 'react';
import {View} from 'react-native';

/** 320dp wide: the narrowest phone a layout has to survive. For stories that lock narrow-width fixes. */
export const narrow = (Story: React.ComponentType) => <View style={{width: 320, maxWidth: '100%'}}><Story /></View>;

/** Right-to-left frame. `dir` is what react-native-web reads to flip logical start/end. */
export const rtl = (Story: React.ComponentType) => <View {...({dir: 'rtl'} as object)}><Story /></View>;

/** Both at once. */
export const narrowRtl = (Story: React.ComponentType) => <View {...({dir: 'rtl'} as object)} style={{width: 320, maxWidth: '100%'}}><Story /></View>;
