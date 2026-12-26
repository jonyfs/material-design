import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {View} from '../rn';
import {useTheme} from './ThemeContext';
import {FoundationPage, FoundationSection, TokenCaption} from '../foundations/FoundationLayout';
import {isolate} from '../foundations/foundations.js';

function ElevationPage() {
  const {colors, elevation, shape} = useTheme();
  return (
    <FoundationPage intro="Elevation tokens carry one level for both platforms: Android reads elevation, iOS and the web read the shadow values.">
      <FoundationSection title="Levels" note="Shadows are faint on a dark surface. In dark mode, separate surfaces with the surface container roles and use the shadow as a second cue.">
        {Object.entries(elevation).map(([name, level]) => (
          <View key={name} style={{width: 128, gap: 16}}>
            <View testID={name} aria-hidden style={[level, {height: 96, borderRadius: shape.medium, backgroundColor: colors.surfaceContainerLow}]} />
            <TokenCaption dense name={name}>
              Elevation {isolate(`${level.elevation}dp`)}{'\n'}
              Shadow offset {isolate(level.shadowOffset.height)}, radius {isolate(level.shadowRadius)}, opacity {isolate(level.shadowOpacity)}
            </TokenCaption>
          </View>
        ))}
      </FoundationSection>
    </FoundationPage>
  );
}

const meta = {
  title: 'Theme/Elevation',
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}, controls: {disable: true}},
  render: () => <ElevationPage />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas}) => {
    const shadows = ['level1', 'level2', 'level3', 'level4', 'level5'].map((name) => getComputedStyle(canvas.getByTestId(name)).boxShadow);
    await expect(shadows).not.toContain('none');
    await expect(new Set(shadows).size).toBe(shadows.length);
  },
};
export const Dark: Story = {tags: ['!autodocs'], globals: {mode: 'dark'}};
/** WCAG 1.4.10: no sideways scrolling at 320px. The first check fails when the viewport was not applied. */
export const NarrowRightToLeft: Story = {
  tags: ['!autodocs'],
  globals: {viewport: {value: 'phoneSmall'}, direction: 'rtl'},
  play: async () => {
    await expect(window.innerWidth).toBe(320);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  },
};
