import React from 'react';
import './fonts.css';
import type {Preview} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {ThemeProvider} from '../src/theme/ThemeProvider';
import {useTheme} from '../src/theme/ThemeContext';
import {themeMeta} from '../src/theme/themes';
import {VARIANTS, VARIANT_LABELS} from '../src/theme/variant-names';

const themeItems = Object.entries(themeMeta as Record<string, {name: string}>).map(([value, m]) => ({
  value,
  title: m.name,
}));

/** Paints the active theme's surface behind the story so contrast is judged on the real background. */
function Surface({children}: {children: React.ReactNode}) {
  const t: any = useTheme();
  return <View style={{padding: 24, minHeight: '100vh' as any, backgroundColor: t?.colors?.surface}}>{children}</View>;
}

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    controls: {expanded: true},

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo'
    }
  },
  globalTypes: {
    theme: {
      description: 'Color theme (101 palettes plus the baseline)',
      toolbar: {title: 'Theme', icon: 'paintbrush', items: [{value: 'baseline', title: 'Baseline'}, ...themeItems], dynamicTitle: true},
    },
    mode: {
      description: 'Light or dark',
      toolbar: {title: 'Mode', icon: 'circlehollow', items: [{value: 'light', title: 'Light'}, {value: 'dark', title: 'Dark'}], dynamicTitle: true},
    },
    contrast: {
      description: 'Contrast level',
      toolbar: {title: 'Contrast', icon: 'contrast', items: [{value: 'standard', title: 'Standard'}, {value: 'medium', title: 'Medium'}, {value: 'high', title: 'High'}], dynamicTitle: true},
    },
    variant: {
      description: 'Scheme variant, generated from the theme seed (Tonal Spot is the shipped scheme)',
      toolbar: {title: 'Variant', icon: 'beaker', items: VARIANTS.map((value) => ({value, title: VARIANT_LABELS[value]})), dynamicTitle: true},
    },
  },
  // axe tells an icon ligature ("visibility") from real text only once the icon font is loaded. Without
  // this wait the a11y test races the font and reports a false label-content-name-mismatch.
  loaders: [
    async () => {
      if (typeof document === 'undefined' || !document.fonts) return;
      await document.fonts.load("24px 'Material Symbols Outlined'", 'visibility');
      await document.fonts.ready;
    },
  ],
  initialGlobals: {theme: 'baseline', mode: 'light', contrast: 'standard', variant: 'tonalSpot'},
  decorators: [
    (Story, ctx) => (
      <ThemeProvider
        theme={ctx.globals.theme === 'baseline' ? undefined : ctx.globals.theme}
        mode={ctx.globals.mode}
        contrast={ctx.globals.contrast}
        variant={ctx.globals.variant}>
        <Surface>
          <Story />
        </Surface>
      </ThemeProvider>
    ),
  ],
};

export default preview;
