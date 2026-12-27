import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from '../rn';
import {useTheme} from './ThemeContext';
import {ThemeProvider} from './ThemeProvider';
import {platformSchemes, platformSlugs} from './platform-schemes.js';
import {VariantsGrid, wcagRatio} from './VariantsGrid';
import {Placeholder} from '../apps/_shared/ui';
import {expect} from 'storybook/test';

const meta = {
  title: 'Theme/Variants',
  tags: ['autodocs'],
  component: VariantsGrid,
  args: {seed: '#6750a4', contrast: 'standard'},
  argTypes: {
    seed: {control: 'color'},
    contrast: {control: 'select', options: ['standard', 'medium', 'high']},
  },
} satisfies Meta<typeof VariantsGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const HighContrast: Story = {args: {contrast: 'high'}};
export const WarmSeed: Story = {args: {seed: '#ff5722'}};

const STATUS = ['success', 'warning', 'info'] as const;

/** The status roles of whichever theme, mode, variant and contrast the toolbar has selected. */
function StatusRolesView() {
  const t = useTheme() as {colors: Record<string, string>; variant?: string};
  const c = t.colors;
  return (
    <View style={{gap: 8}}>
      <Text style={{color: c.onSurface}}>Variant from the toolbar: {t.variant ?? 'tonalSpot'}</Text>
      {STATUS.map((s) => {
        const N = s[0].toUpperCase() + s.slice(1);
        return (
          <View key={s} style={{flexDirection: 'row', gap: 8}}>
            <View style={{backgroundColor: c[s], padding: 12, borderRadius: 12, minWidth: 140}}>
              <Text style={{color: c[`on${N}`]}}>{s} {wcagRatio(c[`on${N}`], c[s]).toFixed(1)}:1</Text>
            </View>
            <View style={{backgroundColor: c[`${s}Container`], padding: 12, borderRadius: 12, minWidth: 180}}>
              <Text style={{color: c[`on${N}Container`]}}>{s} container {wcagRatio(c[`on${N}Container`], c[`${s}Container`]).toFixed(1)}:1</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Success, warning and info roles, harmonised with the theme. Switch the toolbar theme, mode, variant and contrast. */
export const StatusRoles: Story = {render: () => <StatusRolesView />};

/** The toolbar's Mode `Both`: the same story in a light and a dark column, side by side. */
export const LightAndDark: Story = {
  globals: {mode: 'both'},
  render: () => <StatusRolesView />,
  play: async ({canvasElement}) => {
    const columns = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-md-mode] [data-md-mode]'));
    await expect(columns.map((c) => c.dataset.mdMode)).toEqual(['light', 'dark']);
    // `display: contents` on the provider's div: its child is the box on screen.
    const [light, dark] = columns.map((c) => (c.firstElementChild as HTMLElement).getBoundingClientRect());
    await expect(dark!.top).toBe(light!.top);
    await expect(dark!.left).toBeGreaterThanOrEqual(light!.right);
    await expect(getComputedStyle(columns[0]!).colorScheme).toBe('light');
    await expect(getComputedStyle(columns[1]!).colorScheme).toBe('dark');
  },
};

/** `url(#id)` takes the first element with that id on the page: each column's gradient needs its own. */
export const LightAndDarkGradients: Story = {
  globals: {mode: 'both'},
  render: () => <Placeholder seed="both" label="Placeholder" />,
  play: async ({canvasElement}) => {
    const columns = Array.from(canvasElement.querySelectorAll('[data-md-mode] [data-md-mode]'));
    await expect(columns).toHaveLength(2);
    for (const column of columns) {
      const fill = column.querySelector('rect')!.getAttribute('fill')!;
      const id = /url\(#([^)]+)\)/.exec(fill)![1]!;
      await expect(column.contains(document.getElementById(id))).toBe(true);
    }
  },
};

const PAIRS = [['onPrimary', 'primary'], ['onSecondaryContainer', 'secondaryContainer'], ['onSurface', 'surface'], ['onSurfaceVariant', 'surfaceVariant'], ['onError', 'error']] as const;

function PlatformPairs({platform}: {platform: string}) {
  const t = useTheme() as {colors: Record<string, string>};
  const c = t.colors;
  return (
    <View style={{gap: 8, backgroundColor: c.surface, padding: 16, borderRadius: 16}}>
      <Text style={{color: c.onSurface}}>Platform scheme: {platform}</Text>
      {PAIRS.map(([fg, bg]) => (
        <View key={fg} style={{backgroundColor: c[bg], padding: 12, borderRadius: 12}}>
          <Text style={{color: c[fg]}}>{fg} on {bg} {wcagRatio(c[fg], c[bg]).toFixed(1)}:1</Text>
        </View>
      ))}
    </View>
  );
}

type PlatformArgs = {platform: string; mode: 'light' | 'dark'; contrast: 'standard' | 'medium' | 'high'};

/** The library-owned platform schemes (ios, android, windows) through `<ThemeProvider scheme>`, with the ratio of each pair. */
export const PlatformSchemes: StoryObj<PlatformArgs> = {
  args: {platform: 'ios', mode: 'light', contrast: 'standard'},
  argTypes: {
    platform: {control: 'select', options: platformSlugs},
    mode: {control: 'select', options: ['light', 'dark']},
    contrast: {control: 'select', options: ['standard', 'medium', 'high']},
  },
  render: ({platform, mode, contrast}) => (
    <ThemeProvider scheme={platformSchemes[platform]} mode={mode} contrast={contrast}>
      <PlatformPairs platform={platform} />
    </ThemeProvider>
  ),
};
