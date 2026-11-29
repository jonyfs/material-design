import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {ThemeProvider, useTheme} from '../../theme/ThemeProvider';
import {GlassSurface} from './GlassSurface';

/** Bright stripes behind a panel, so the blur has detail to act on. */
const STRIPES = ['#00e5ff', '#ff4fa3', '#2bff88', '#ffd84d', '#a77bff', '#00e5ff', '#ff4fa3', '#2bff88'];
function Backdrop({children}: {children: React.ReactNode}) {
  return (
    <View style={{maxWidth: 400, padding: 20}}>
      <View style={[{position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, flexDirection: 'row'}]}>
        {STRIPES.map((c, i) => (
          <View key={i} style={{flex: 1, backgroundColor: i % 2 ? '#000' : c}} />
        ))}
      </View>
      {children}
    </View>
  );
}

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

/**
 * Drag the `intensity` control: the stripes behind the panel blur more or less.
 *
 * Two things in the component hide the blur in the other stories, and this story works around both:
 * the root paints an opaque scrim under the glass (its contrast guarantee), and the blur is a CSS
 * `backdrop-filter`, which blurs only what is behind the panel. So this story overrides the root
 * background to transparent through `style` and puts stripes behind it. Without a native blur the
 * component also raises its tint to 86% opacity, so the effect stays subtle. Text contrast is not
 * guaranteed in this story.
 */
export const Intensity: Story = {
  args: {intensity: 100},
  render: (args) => (
    <Backdrop>
      <GlassSurface {...args} style={{maxWidth: 360, backgroundColor: 'transparent'}}>
        <Label>Blur strength follows the intensity control</Label>
      </GlassSurface>
    </Backdrop>
  ),
};
