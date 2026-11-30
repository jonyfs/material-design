import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from '../rn';
import {useTheme} from './ThemeContext';
import {VariantsGrid, wcagRatio} from './VariantsGrid';

const meta = {
  title: 'Theme/Variants',
  component: VariantsGrid,
  tags: ['autodocs'],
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
