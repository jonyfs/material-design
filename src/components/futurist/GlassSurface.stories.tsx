import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {useTheme} from '../../theme/ThemeProvider';
import {GlassSurface} from './GlassSurface';
import {futuristDecorator, OutsideFuturist} from './OutsideFuturist';

/** Child text in the theme's on-surface role, so it follows the contrast toolbar. */
function Label({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface}}>{children}</Text>;
}

/** A deliberately busy backdrop: hard-edged colour blocks and high-contrast stripes, so blur is obvious. */
function Backdrop({children}: {children: React.ReactNode}) {
  const stripes = ['#ff3d71', '#ffd60a', '#00e5ff', '#ffffff', '#7c4dff', '#000000', '#00c853'];
  return (
    <View style={{padding: 24, overflow: 'hidden', backgroundColor: '#000', minHeight: 160, justifyContent: 'center'}}>
      <View pointerEvents="none" style={{position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, flexDirection: 'row'}}>
        {Array.from({length: 28}, (_, i) => (
          <View key={i} style={{flex: 1, backgroundColor: stripes[i % stripes.length], transform: [{skewX: '-12deg'}]}} />
        ))}
      </View>
      {children}
    </View>
  );
}

const VERDICT = "Blur, tint and edge render under every theme. It needs hex or rgb colours and something behind it to blur.";

const meta = {
  title: 'Futurist/GlassSurface',
  tags: ['autodocs'],
  component: GlassSurface,
  args: {prism: false, float: false, intensity: 40},
  parameters: {
    docs: {
      description: {
        component:
          '`intensity` drives both the blur of the backdrop and the opacity of the tint. Drag it over the busy ' +
          'stripe backdrop: at 0 the panel is nearly opaque, at 100 the backdrop shows through blurred. The tint ' +
          'opacity never falls below the value that keeps the label at 4.5:1 contrast over the worst backdrop.',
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
      <Label>Frosted panel over a busy backdrop</Label>
    </GlassSurface>
  ),
  decorators: [futuristDecorator((children) => <Backdrop>{children}</Backdrop>)],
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


/** The theme contract in the story: light and dark under a non-futurist theme (the Theme toolbar picks which). */
export const OutsideFuturistTheme: Story = {
  name: 'Outside the futurist theme',
  parameters: {outsideFuturist: true},
  render: (args, ctx) => (
    <OutsideFuturist globals={ctx.globals} verdict="yes" summary={VERDICT}>
      {() => (
        <Backdrop>
          <GlassSurface {...args} style={{maxWidth: 360}}>
            <Label>Frosted panel over a busy backdrop</Label>
          </GlassSurface>
        </Backdrop>
      )}
    </OutsideFuturist>
  ),
};
