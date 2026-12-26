import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {Text, View, type TextStyle} from '../rn';
import {useTheme} from './ThemeContext';
import {FoundationPage, FoundationSection, TokenCaption} from '../foundations/FoundationLayout';
import {isolate, tokenLabel} from '../foundations/foundations.js';

const EMPHASIZED = /Emphasized$/;

function TypeRow({name, style}: {name: string; style: TextStyle}) {
  const {colors} = useTheme();
  const {fontSize, lineHeight, fontWeight, letterSpacing = 0} = style;
  return (
    <View style={{width: '100%', gap: 4}}>
      <Text testID={name} style={[style, {color: colors.onSurface}]}>{tokenLabel(name.replace(EMPHASIZED, ''))}</Text>
      <TokenCaption name={name}>
        Size {isolate(String(fontSize))}, line height {isolate(String(lineHeight))}, weight {isolate(String(fontWeight))}, letter spacing {isolate(String(letterSpacing))}
      </TokenCaption>
    </View>
  );
}

function TypescalePage() {
  const {typescale} = useTheme();
  const styles = Object.entries(typescale) as [string, TextStyle][];
  return (
    <FoundationPage intro="Each style of the type scale, drawn with its own token. Sizes are in dp and grow with the system text size.">
      <FoundationSection title="Baseline">
        {styles.filter(([name]) => !EMPHASIZED.test(name)).map(([name, style]) => <TypeRow key={name} name={name} style={style} />)}
      </FoundationSection>
      <FoundationSection title="Emphasized" note="Same sizes and line heights as the baseline, one step heavier. Use them for selection, a key action or a headline.">
        {styles.filter(([name]) => EMPHASIZED.test(name)).map(([name, style]) => <TypeRow key={name} name={name} style={style} />)}
      </FoundationSection>
    </FoundationPage>
  );
}

const meta = {
  title: 'Theme/Typescale',
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}, controls: {disable: true}},
  render: () => <TypescalePage />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas}) => {
    for (const name of ['displayLarge', 'titleMediumEmphasized', 'labelSmall']) {
      const {fontSize, fontWeight} = getComputedStyle(canvas.getByTestId(name));
      await expect(canvas.getByTestId(name).nextElementSibling).toHaveTextContent(new RegExp(`Size \\W*${parseFloat(fontSize)}\\W.*weight \\W*${fontWeight}\\W`));
    }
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
