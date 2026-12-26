import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {View} from '../rn';
import {useTheme} from './ThemeContext';
import {FoundationPage, FoundationSection, TokenCaption} from '../foundations/FoundationLayout';
import {isolate} from '../foundations/foundations.js';

/** Two fit side by side at 320px, and the tile is tall enough to tell the largest step from `full`. */
const TILE = 128;

function ShapePage() {
  const {colors, shape} = useTheme();
  return (
    <FoundationPage intro="Corner radius tokens, smallest first. A radius larger than half the height gives a pill or a circle, which is how full works at any size.">
      <FoundationSection title="Corner radius">
        {Object.entries(shape).sort(([, a], [, b]) => a - b).map(([name, radius]) => (
          <View key={name} style={{width: TILE, gap: 8}}>
            <View testID={name} aria-hidden style={{height: TILE, borderRadius: radius, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.secondaryContainer}} />
            <TokenCaption dense name={name}>{radius >= TILE / 2 ? 'Fully rounded' : `Radius ${isolate(`${radius}dp`)}`}</TokenCaption>
          </View>
        ))}
      </FoundationSection>
    </FoundationPage>
  );
}

const meta = {
  title: 'Theme/Shape',
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}, controls: {disable: true}},
  render: () => <ShapePage />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas}) => {
    const tile = canvas.getByTestId('largeIncreased');
    await expect(tile.nextElementSibling).toHaveTextContent(getComputedStyle(tile).borderTopLeftRadius.replace('px', 'dp'));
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
