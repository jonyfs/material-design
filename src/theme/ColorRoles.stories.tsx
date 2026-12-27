import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {Text, View} from '../rn';
import {useTheme} from './ThemeContext';
import {FoundationPage, FoundationSection, TokenCaption} from '../foundations/FoundationLayout';
import {colorRoleGroups, contrastVerdict, formatRatio, isolate, unpairedRoles} from '../foundations/foundations.js';
import {wcagRatio} from './VariantsGrid';

type Roles = Record<string, string>;

/** Background role as the tile, foreground role on it: letters when the role carries text, a disc when it does not. */
function PairSample({fg, bg, colors}: {fg: string; bg: string; colors: Roles}) {
  const {shape, typescale} = useTheme();
  const carriesText = /^(on|inverseOn)[A-Z]/.test(fg);
  return (
    <View testID={`${fg}/${bg}`} aria-hidden style={{width: 56, height: 56, borderRadius: shape.medium, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors[bg], alignItems: 'center', justifyContent: 'center'}}>
      {carriesText ? <Text style={[typescale.titleLarge, {color: colors[fg]}]}>Aa</Text> : <View style={{width: 28, height: 28, borderRadius: 14, backgroundColor: colors[fg]}} />}
    </View>
  );
}

function ColorRolesPage() {
  const theme = useTheme();
  const colors: Roles = theme.colors;
  return (
    <FoundationPage intro={`Every color role of the active theme (${theme.themeName}, ${theme.mode}, ${theme.contrastLevel} contrast), on the role it is used with. The ratio is measured on the colors shown and changes with the toolbar.`}>
      {colorRoleGroups(colors).map(({title, pairs}) => (
        <FoundationSection key={title} title={title}>
          {pairs.map(([fg, bg]) => {
            const ratio = wcagRatio(colors[fg], colors[bg]);
            return (
              <View key={`${fg}/${bg}`} style={{width: 272, flexDirection: 'row', gap: 12, alignItems: 'center'}}>
                <PairSample fg={fg} bg={bg} colors={colors} />
                <View style={{flex: 1}}>
                  <TokenCaption name={`${fg} on ${bg}`}>
                    {isolate(formatRatio(ratio))}, {contrastVerdict(ratio)}{'\n'}
                    {isolate(colors[fg])} on {isolate(colors[bg])}
                  </TokenCaption>
                </View>
              </View>
            );
          })}
        </FoundationSection>
      ))}
      <FoundationSection title="Roles without a pair" note="Nothing is written on these, so they have no contrast ratio.">
        {unpairedRoles(colors).map((role) => (
          <View key={role} style={{width: 272, flexDirection: 'row', gap: 12, alignItems: 'center'}}>
            <View aria-hidden style={{width: 56, height: 56, borderRadius: theme.shape.medium, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors[role]}} />
            <View style={{flex: 1}}><TokenCaption name={role}>{isolate(colors[role])}</TokenCaption></View>
          </View>
        ))}
      </FoundationSection>
    </FoundationPage>
  );
}

const meta = {
  title: 'Theme/Color roles',
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}, controls: {disable: true}},
  render: () => <ColorRolesPage />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const toHex = (rgb: string) => `#${(rgb.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;

/** The printed ratio must be the ratio of the two colors the browser painted, whatever the toolbar selected. */
const ratioMatchesPaint: Story['play'] = async ({canvas}) => {
  for (const pair of ['onPrimary/primary', 'onSurfaceVariant/surface', 'onWarningContainer/warningContainer']) {
    const tile = canvas.getByTestId(pair);
    const painted = wcagRatio(toHex(getComputedStyle(tile.firstElementChild!).color), toHex(getComputedStyle(tile).backgroundColor));
    await expect(tile.nextElementSibling).toHaveTextContent(formatRatio(painted));
  }
};

export const Default: Story = {play: ratioMatchesPaint};
export const Dark: Story = {tags: ['!autodocs'], globals: {mode: 'dark'}, play: ratioMatchesPaint};
export const BrandTheme: Story = {
  tags: ['!autodocs'],
  globals: {theme: 'periwinkle'},
  play: async (context) => {
    await ratioMatchesPaint(context);
    await expect(context.canvas.getByText(/active theme \(Periwinkle, light/)).toBeVisible();
  },
};
export const HighContrast: Story = {
  tags: ['!autodocs'],
  globals: {contrast: 'high'},
  play: async (context) => {
    await ratioMatchesPaint(context);
    await expect(context.canvas.getByText(/high contrast/)).toBeVisible();
  },
};
/** WCAG 1.4.10: no sideways scrolling at 320px. The first check fails when the viewport was not applied. */
export const NarrowRightToLeft: Story = {
  tags: ['!autodocs'],
  globals: {viewport: {value: 'phoneSmall'}, direction: 'rtl'},
  play: async () => {
    await expect(window.innerWidth).toBe(320);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  },
};
