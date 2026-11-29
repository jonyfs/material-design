import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {ThemeProvider, useTheme} from '../../theme/ThemeProvider';
import {GlassSurface} from './GlassSurface';

/** Child text in the theme's on-surface role, so it follows the contrast toolbar. */
function Label({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface}}>{children}</Text>;
}

const meta = {
  title: 'Futurist/GlassSurface',
  component: GlassSurface,
  tags: ['autodocs'],
  args: {prism: false, float: false, intensity: 40},
  parameters: {
    docs: {
      description: {
        component:
          'Known gap: the `intensity` control has no visible effect in this Storybook. On the web the blur is a ' +
          'CSS `backdrop-filter` on the tint layer, and that same layer paints an opaque background ' +
          '(`surfaceContainerHigh`) at 86% opacity, because no native blur is installed (`hasNativeBlur` is false ' +
          'in `src/blur.tsx`). The opaque background covers the blurred backdrop, so only the tint shows. Making ' +
          'the blur visible needs a change in the component, tracked as debt on the pull request.',
      },
    },
  },
  argTypes: {
    prism: {control: 'boolean'},
    float: {control: 'boolean'},
    /* No default: any truthy layer applies a -32px top offset meant for stacking panels. */
    layer: {control: 'inline-radio', options: [1, 2, 3]},
    intensity: {control: {type: 'range', min: 0, max: 100, step: 5}},
  },
  render: (args) => (
    <GlassSurface {...args} style={{maxWidth: 360}}>
      <Label>Frosted panel over a dark field</Label>
    </GlassSurface>
  ),
  decorators: [
    (Story, ctx) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode={ctx.globals.mode} contrast={ctx.globals.contrast}>
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof GlassSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Prism: Story = {args: {prism: true}};
export const Floating: Story = {args: {float: true}};

/** `layer` offsets each panel so a stack reads as separate planes: a base panel, then layers 1, 2 and 3. */
export const Layers: Story = {
  render: (args) => (
    <View style={{maxWidth: 420, paddingTop: 8}}>
      <GlassSurface {...args} style={{maxWidth: 300}}>
        <Label>Base panel</Label>
      </GlassSurface>
      {([1, 2, 3] as const).map((layer) => (
        <GlassSurface key={layer} {...args} layer={layer} style={{maxWidth: 300}}>
          <Label>{'Layer ' + layer}</Label>
        </GlassSurface>
      ))}
    </View>
  ),
};

