import React from 'react';
import {View, Text} from '../../rn';
import {ThemeProvider, useTheme} from '../../theme/ThemeProvider';

/**
 * Story helpers for the futurist category. Not part of the component API: only `*.stories.tsx` files
 * import this module, and it is not exported from any barrel.
 *
 * `futuristDecorator` is the frame every futurist story used to carry inline (the futurist theme on a
 * pure black surface). A story that sets `parameters.outsideFuturist` skips it, so the frame does not
 * sit around the non-futurist panes.
 *
 * `OutsideFuturist` renders the same content twice, light and dark, under a theme that is NOT
 * futurist, with a caption stating the verdict. The theme follows the Theme toolbar; if the toolbar
 * is on `futurist` (or on Baseline) the baseline theme is used, so the story never silently shows the
 * futurist scope as "outside".
 */

export type Verdict = 'yes' | 'partially' | 'no';

type StoryContext = {globals: Record<string, any>; parameters: Record<string, any>};

/** Futurist theme in the mode of the surrounding theme, so each column of the toolbar's Mode `Both` keeps its own. */
function FuturistTheme({contrast, children}: {contrast?: string; children: React.ReactNode}) {
  const {mode} = useTheme() as {mode: 'light' | 'dark'};
  return <ThemeProvider theme="futurist" mode={mode} contrast={contrast}>{children}</ThemeProvider>;
}

/** The inline frame used by the in-theme stories: futurist theme, pure black page. */
export function futuristDecorator(frame?: (children: React.ReactNode) => React.ReactNode) {
  const wrap = frame || ((children: React.ReactNode) => <View style={{backgroundColor: '#000', padding: 24}}>{children}</View>);
  return (Story: React.ComponentType, ctx: StoryContext) =>
    ctx.parameters.outsideFuturist ? (
      <Story />
    ) : (
      <FuturistTheme contrast={ctx.globals.contrast}>
        {wrap(<Story />)}
      </FuturistTheme>
    );
}

/** The theme the outside story renders: the toolbar's theme, never futurist. */
export function outsideTheme(globals: Record<string, any>): string | undefined {
  const t = globals.theme;
  return !t || t === 'baseline' || t === 'futurist' ? undefined : t;
}

const VERDICT_LABEL: Record<Verdict, string> = {
  yes: 'Works outside futurist: yes',
  partially: 'Works outside futurist: partially',
  no: 'Works outside futurist: no',
};

function Pane({title, themeName, verdict, summary, children}: {
  title: string; themeName: string; verdict: Verdict; summary: string; children: React.ReactNode;
}) {
  const {colors} = useTheme();
  return (
    <View
      accessibilityRole="group"
      accessibilityLabel={`${title} pane`}
      style={{flexGrow: 1, flexBasis: 320, minWidth: 280, padding: 20, gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 12}}>
      <Text style={{color: colors.onSurface, fontWeight: '700', fontSize: 14}}>
        {`${title} mode, ${themeName} theme`}
      </Text>
      <Text style={{color: colors.onSurface, fontSize: 13}}>{`${VERDICT_LABEL[verdict]}. ${summary}`}</Text>
      <View>{children}</View>
    </View>
  );
}

export function OutsideFuturist({globals, verdict, summary, children}: {
  globals: Record<string, any>;
  verdict: Verdict;
  summary: string;
  /** Rendered once per pane, inside that pane's theme. */
  children: React.ReactNode | (() => React.ReactNode);
}) {
  const theme = outsideTheme(globals);
  const themeName = theme || 'baseline';
  const body = () => (typeof children === 'function' ? (children as () => React.ReactNode)() : children);
  return (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
      {(['light', 'dark'] as const).map((mode) => (
        <ThemeProvider key={mode} theme={theme} mode={mode} contrast={globals.contrast} variant={globals.variant}>
          <Pane title={mode === 'light' ? 'Light' : 'Dark'} themeName={themeName} verdict={verdict} summary={summary}>
            {body()}
          </Pane>
        </ThemeProvider>
      ))}
    </View>
  );
}
