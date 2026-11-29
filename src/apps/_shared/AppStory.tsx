import React from 'react';
import {View, Platform, type ViewStyle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {layout, type Device} from './core';

/**
 * Story helpers for `Apps/<Name>`. The theme, mode and contrast come from the Storybook toolbar through
 * the global decorator in `.storybook/preview.tsx`; this frame only sizes the app.
 *
 * Usage in `<Name>.stories.tsx`:
 *   const meta = {title: 'Apps/Name', tags: ['autodocs'], parameters: appParameters, argTypes: appArgTypes,
 *     args: appArgs, render: (a) => <AppFrame device={a.device}><NameApp /></AppFrame>} satisfies Meta<AppFrameArgs>;
 */
export interface AppFrameArgs { device: Device; }

export const appArgs: AppFrameArgs = {device: 'auto'};

export const appArgTypes = {
  device: {
    control: 'radio',
    options: ['auto', 'phone', 'tablet', 'desktop'],
    description: 'Container width: phone 360x640, tablet 768x1024, desktop 1280x800, or auto to fill the canvas.',
  },
} as const;

export const appParameters = {
  layout: 'fullscreen',
  docs: {story: {inline: false, iframeHeight: 860}},
  viewport: {
    options: {
      phone: {name: 'Phone 360x640', styles: {width: '360px', height: '640px'}, type: 'mobile'},
      tablet: {name: 'Tablet 768x1024', styles: {width: '768px', height: '1024px'}, type: 'tablet'},
      desktop: {name: 'Desktop 1280x800', styles: {width: '1280px', height: '800px'}, type: 'desktop'},
    },
  },
} as const;

/** Sizes the app like a device and draws the outline in theme tokens. */
export function AppFrame({device = 'auto', children}: {device?: Device; children: React.ReactNode}) {
  const {colors, shape} = useTheme();
  const w = layout.deviceWidth(device);
  const h = layout.deviceHeight(device);
  const fixed = w !== undefined;
  // `auto` fills the canvas: CSS calc() on the web, the parent's height elsewhere.
  const fill: ViewStyle = Platform.OS === 'web' ? ({height: 'calc(100vh - 48px)'} as unknown as ViewStyle) : {flex: 1};
  return (
    <View
      style={[
        {backgroundColor: colors.surface, borderColor: colors.outlineVariant, borderWidth: 1, overflow: 'hidden', alignSelf: 'center', width: '100%'},
        fixed
          ? {maxWidth: w, height: h, borderRadius: device === 'phone' ? shape.extraLarge : shape.large}
          : {...fill, borderRadius: shape.medium},
      ]}>
      {React.Children.map(children, (c) => (React.isValidElement(c) && fixed ? React.cloneElement(c as React.ReactElement<any>, {width: w}) : c))}
    </View>
  );
}
