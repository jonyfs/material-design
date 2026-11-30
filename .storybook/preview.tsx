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
function Surface({children, viewMode}: {children: React.ReactNode; viewMode?: string}) {
  const t: any = useTheme();
  // Full viewport height only in the story iframe; docs pages render stories inline and would otherwise
  // give every example a viewport-tall block.
  const minHeight = viewMode === 'story' ? ('100vh' as any) : undefined;
  return <View style={{padding: 24, minHeight, backgroundColor: t?.colors?.surface}}>{children}</View>;
}

const preview: Preview = {
  // Every story file gets an autodocs page; opt a file out with `tags: ['!autodocs']`.
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    controls: {expanded: true, sort: 'requiredFirst', matchers: {color: /(background|color)$/i, date: /Date$/i}},
    docs: {toc: true},
    // 'todo' shows axe violations in the panel only; a story or file that is clean sets 'error' to gate on them. See docs/testing.md.
    a11y: {test: 'todo'},
    // Order of the sidebar roots, then alphabetical inside each. Docs lists the English tree first.
    options: {
      storySort: {
        method: 'alphabetical',
        order: ['Docs', ['Welcome', 'English', 'Español', 'Português (Brasil)'], 'Theme', 'Core', 'Buttons', 'Forms', 'Navigation', 'Collections', 'Sheets', 'Charts', 'Expressive', 'Futurist', 'Apps', 'Screens'],
      },
    },
    // Shared by every story. Apps pick one with the viewport toolbar or `globals.viewport`; AppFrame's
    // `device` arg still sizes the frame inside the canvas.
    viewport: {
      options: {
        phone: {name: 'Phone 360x640', styles: {width: '360px', height: '640px'}, type: 'mobile'},
        foldable: {name: 'Foldable 673x841', styles: {width: '673px', height: '841px'}, type: 'tablet'},
        tablet: {name: 'Tablet 768x1024', styles: {width: '768px', height: '1024px'}, type: 'tablet'},
        desktop: {name: 'Desktop 1280x800', styles: {width: '1280px', height: '800px'}, type: 'desktop'},
      },
    },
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
      // A blocked, failed or slow font request must never stop a story from rendering: cap the wait and swallow errors.
      const settled = Promise.all([document.fonts.load("24px 'Material Symbols Outlined'", 'visibility'), document.fonts.ready]).catch(() => undefined);
      await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, 3000))]);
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
        <Surface viewMode={ctx.viewMode}>
          <Story />
        </Surface>
      </ThemeProvider>
    ),
  ],
};

export default preview;
