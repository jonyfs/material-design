import React from 'react';
import './fonts.css';
import type {Preview} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import a11yGate from './a11y-gate.json';
import {resolveA11y, type Gate} from './a11y-gate';
import {forceReduced} from '../src/reducedMotion';
import {TextScaleContext} from '../src/components/TouchTarget';
import {ThemeProvider} from '../src/theme/ThemeProvider';
import {useTheme} from '../src/theme/ThemeContext';
import {themeMeta} from '../src/theme/themes';
import {VARIANTS, VARIANT_LABELS} from '../src/theme/variant-names';

const themeItems = Object.entries(themeMeta as Record<string, {name: string}>).map(([value, m]) => ({
  value,
  title: m.name,
}));

/** Re-reads reduced motion (`globalThis.__mdReducedMotion`, see src/a11y.ts) and direction on every toolbar change. */
function Environment({dir, scale, reduced, children}: {dir: string; scale: number; reduced: boolean; children: React.ReactNode}) {
  // Set during render so the first read of useReducedMotion on the remount below already sees it.
  forceReduced(globalThis as any, reduced);
  React.useEffect(() => () => { delete (globalThis as any).__mdReducedMotion; }, []);
  React.useEffect(() => {
    document.documentElement.dir = dir;
    return () => {
      document.documentElement.dir = 'ltr';
    };
  }, [dir]);
  // `zoom` scales the whole canvas: react-native-web has no system font scale, so this is the closest preview of
  // large text (layout reflows the way it does at 150% and 200%). TextScaleContext grows the touch targets too.
  const style: any = {zoom: scale};
  return (
    <TextScaleContext.Provider value={scale}>
      <View key={`${reduced}`} dir={dir as any} style={[{direction: dir as any}, style]}>
        {children}
      </View>
    </TextScaleContext.Provider>
  );
}

/**
 * Lets layout-driven state land before axe reads the page: `onLayout` reports after a frame, and only then does, for
 * example, a sheet whose body overflows make it focusable. Capped, because a page that does not paint runs no frames.
 */
const settle = () => Promise.race([
  new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve)))),
  new Promise<void>((resolve) => setTimeout(resolve, 500)),
]);

/** Paints the active theme's surface behind the story so contrast is judged on the real background. */
function Surface({children, viewMode}: {children: React.ReactNode; viewMode?: string}) {
  const t: any = useTheme();
  // Full viewport height only in the story iframe; docs pages render stories inline and would otherwise
  // give every example a viewport-tall block.
  const minHeight = viewMode === 'story' ? ('100vh' as any) : undefined;
  return <View style={{padding: 24, minHeight, backgroundColor: t?.colors?.surface}}>{children}</View>;
}

/** The toolbar's theme around `children`, in one mode. */
function Themed({globals, mode, children}: {globals: Record<string, any>; mode: string; children: React.ReactNode}) {
  return (
    <ThemeProvider
      theme={globals.theme === 'baseline' ? undefined : globals.theme}
      mode={mode as 'light' | 'dark'}
      contrast={globals.contrast}
      variant={globals.variant}>
      {children}
    </ThemeProvider>
  );
}

/**
 * Mode `both`: the story drawn twice, a light and a dark column side by side. The `transform` makes each column the
 * containing block of its `position: fixed` layers (screen backdrops), so one column never covers the other.
 */
function Columns({globals, children}: {globals: Record<string, any>; children: (mode: string) => React.ReactNode}) {
  return (
    <View style={{flexDirection: 'row', alignItems: 'stretch'}}>
      {['light', 'dark'].map((mode) => (
        <View key={mode} style={{flex: 1, minWidth: 0, overflow: 'auto' as any, transform: [{translateX: 0}]}}>
          <Themed globals={globals} mode={mode}>{children(mode)}</Themed>
        </View>
      ))}
    </View>
  );
}

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    controls: {expanded: true, sort: 'requiredFirst', matchers: {color: /(background|color)$/i, date: /Date$/i}},
    docs: {toc: true},
    // Only a starting value: the `afterEach` below raises it to 'error' for every story that a11y-gate.json does not list.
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
        // WCAG 1.4.10 Reflow is judged at 320 CSS px.
        phoneSmall: {name: 'Small phone 320x568', styles: {width: '320px', height: '568px'}, type: 'mobile'},
        phone: {name: 'Phone 360x640', styles: {width: '360px', height: '640px'}, type: 'mobile'},
        phoneLarge: {name: 'Large phone 412x915', styles: {width: '412px', height: '915px'}, type: 'mobile'},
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
      description: 'Light, dark, or both side by side',
      toolbar: {title: 'Mode', icon: 'circlehollow', items: [{value: 'light', title: 'Light'}, {value: 'dark', title: 'Dark'}, {value: 'both', title: 'Both'}], dynamicTitle: true},
    },
    contrast: {
      description: 'Contrast level',
      toolbar: {title: 'Contrast', icon: 'contrast', items: [{value: 'standard', title: 'Standard'}, {value: 'medium', title: 'Medium'}, {value: 'high', title: 'High'}], dynamicTitle: true},
    },
    variant: {
      description: 'Scheme variant, generated from the theme seed (Tonal Spot is the shipped scheme)',
      toolbar: {title: 'Variant', icon: 'beaker', items: VARIANTS.map((value) => ({value, title: VARIANT_LABELS[value]})), dynamicTitle: true},
    },
    direction: {
      description: 'Text direction (left to right or right to left)',
      toolbar: {title: 'Direction', icon: 'transfer', items: [{value: 'ltr', title: 'Left to right'}, {value: 'rtl', title: 'Right to left'}], dynamicTitle: true},
    },
    textScale: {
      description: 'Text scale (1, 1.5 or 2 times)',
      toolbar: {title: 'Text scale', icon: 'zoom', items: [{value: '1', title: '1x'}, {value: '1.5', title: '1.5x'}, {value: '2', title: '2x'}], dynamicTitle: true},
    },
    motion: {
      description: 'Motion preference',
      toolbar: {title: 'Motion', icon: 'play', items: [{value: 'full', title: 'Full motion'}, {value: 'reduced', title: 'Reduced motion'}], dynamicTitle: true},
    },
  },
  // Sets each story's accessibility level from a11y-gate.json. It is an afterEach because a project's afterEach runs after
  // those of the file and the story, and right before the one of addon-a11y, which runs axe.
  afterEach: async (ctx) => {
    if (ctx.reporting.reports.some((r) => r.type === 'a11y')) throw new Error('axe ran before the accessibility gate set its level: see .storybook/a11y-gate.ts');
    const story = {id: ctx.id, title: ctx.title, manual: ctx.storyGlobals?.a11y?.manual === true, ghostStories: !!ctx.storyGlobals?.ghostStories};
    ctx.parameters.a11y = resolveA11y(a11yGate as Gate, story, ctx.parameters.a11y, import.meta.env.STORYBOOK_A11Y_ALL === '1');
    await settle();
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
  initialGlobals: {theme: 'baseline', mode: 'light', contrast: 'standard', variant: 'tonalSpot', direction: 'ltr', textScale: '1', motion: 'full'},
  decorators: [
    (Story, ctx) => {
      const both = ctx.globals.mode === 'both';
      const story = () => (
        <Surface viewMode={ctx.viewMode}>
          <Story />
        </Surface>
      );
      /* The same two outer layers in every mode: tests rely on that DOM order, and `Environment` must stay mounted
         when the toolbar changes mode, or its cleanup would drop the forced reduced motion. */
      return (
        <Themed globals={ctx.globals} mode={both ? 'light' : ctx.globals.mode}>
          <Environment dir={ctx.globals.direction ?? 'ltr'} scale={Number(ctx.globals.textScale ?? 1)} reduced={ctx.globals.motion === 'reduced'}>
            {both ? <Columns globals={ctx.globals}>{story}</Columns> : story()}
          </Environment>
        </Themed>
      );
    },
  ],
};

export default preview;
