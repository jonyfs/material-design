import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {VariableHeading} from './VariableHeading';

const meta = {
  title: 'Futurist/VariableHeading',
  component: VariableHeading,
  tags: ['autodocs'],
  args: {children: 'Signal and noise', trigger: 'press'},
  argTypes: {
    trigger: {control: 'inline-radio', options: ['press', 'scroll', 'none']},
    axes: {control: 'object'},
  },
  parameters: {
    docs: {
      description: {
        component:
          'Known gap: this Storybook does not load the Roboto Flex variable font. The heading sets ' +
          '`fontVariationSettings`, but without a variable face the browser falls back to a static font, so the ' +
          '`wdth` and `slnt` axes do nothing and `wght` only lands on the fallback\'s nearest weight. The stories ' +
          'show the API and the triggers, not the axis motion. Loading the font is tracked as debt on the pull request.',
      },
    },
  },
  decorators: [
    (Story, ctx) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode={ctx.globals.mode} contrast={ctx.globals.contrast}>
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof VariableHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnPress: Story = {};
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
