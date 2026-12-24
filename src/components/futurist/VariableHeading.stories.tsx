import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {expect, within} from 'storybook/test';
import {ThemeContext, useTheme, type Theme} from '../../theme/ThemeContext';
import {VariableHeading} from './VariableHeading';
import {futuristDecorator, OutsideFuturist} from './OutsideFuturist';

const VERDICT = "Reads onSurface only. It needs the Roboto Flex font, which is an app asset and not a theme token.";

const meta = {
  title: 'Futurist/VariableHeading',
  tags: ['autodocs'],
  component: VariableHeading,
  args: {children: 'Signal and noise', trigger: 'press'},
  argTypes: {
    trigger: {control: 'inline-radio', options: ['press', 'scroll', 'none']},
    axes: {control: 'object'},
  },
  parameters: {
    docs: {
      description: {
        component:
          'Needs the Roboto Flex variable font to show the `wght`, `wdth` and `slnt` axes. This Storybook loads it from ' +
          '`@fontsource-variable/roboto-flex` (see `.storybook/fonts.css`). In your own app, load the same font under the ' +
          'family name `Roboto Flex`, otherwise the heading falls back to a static font.',
      },
    },
  },
  decorators: [futuristDecorator()],
} satisfies Meta<typeof VariableHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hover (web) or press (native) the heading and the weight, width and slant change. */
export const Default: Story = {name: 'On press'};
/** Weight follows the page scroll position. The spacer gives the page a scroll range; scroll down one screen height to go from light to heavy. */
export const OnScroll: Story = {
  args: {trigger: 'scroll'},
  render: (args) => (
    <View>
      {/* Sticky so the heading stays in view over the whole one-viewport range the weight maps to. */}
      <View style={{position: 'sticky' as 'relative', top: 0, zIndex: 1}}>
        <VariableHeading {...args} />
      </View>
      <View style={{height: 1600}} />
    </View>
  ),
};
export const FixedLight: Story = {args: {trigger: 'none', axes: {wght: 200}}};
export const FixedHeavy: Story = {args: {trigger: 'none', axes: {wght: 900, wdth: 110}}};

/** The theme contract in the story: light and dark under a non-futurist theme (the Theme toolbar picks which). */
export const OutsideFuturistTheme: Story = {
  name: 'Outside the futurist theme',
  args: {trigger: 'none', axes: {wght: 700, wdth: 110}},
  parameters: {outsideFuturist: true},
  render: (args, ctx) => (
    <OutsideFuturist globals={ctx.globals} verdict="yes" summary={VERDICT}>
      {() => <VariableHeading {...args} />}
    </OutsideFuturist>
  ),
};

/** Under reduced motion the axes change without the 350 ms transition (the Motion toolbar forces it here). */
export const ReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const heading = await within(canvasElement).findByRole('heading', {name: 'Signal and noise'});
    const s = getComputedStyle(heading);
    await expect(s.transitionDuration.split(',').every((d) => parseFloat(d) === 0), `transition ${s.transition}`).toBe(true);
  },
};

function BrandedHeading(props: React.ComponentProps<typeof VariableHeading>) {
  return <VariableHeading {...props} style={useTheme().typescale.headlineMedium as object} />;
}

/** A theme's own `typeface.brand` does not take over a heading styled with a type role: the axes need Roboto Flex. */
export const BrandTypeface: Story = {
  argTypes: {trigger: {control: false}, axes: {control: false}},
  render: function Render(args) {
    const base = useTheme();
    return (
      <ThemeContext.Provider value={{...base, typeface: {...base.typeface, brand: 'Acme Display'}} as Theme}>
        <BrandedHeading {...args} />
      </ThemeContext.Provider>
    );
  },
  play: async ({canvas}) => {
    await expect(getComputedStyle(await canvas.findByRole('heading')).fontFamily).toContain('Roboto Flex');
  },
};
