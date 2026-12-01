import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {useTheme} from '../../theme/ThemeProvider';
import {ChamferPanel} from './ChamferPanel';
import {futuristDecorator, OutsideFuturist} from './OutsideFuturist';

/** Child text in the theme's on-surface role, so it follows the contrast toolbar. */
function Label({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface}}>{children}</Text>;
}

const VERDICT = "Reads two roles that every theme defines. The fill is tonal, so use edge to outline it.";

const meta = {
  title: 'Futurist/ChamferPanel',
  tags: ['autodocs'],
  component: ChamferPanel,
  args: {size: 'md', corners: 'diagonal', edge: false},
  argTypes: {
    size: {control: 'inline-radio', options: ['sm', 'md', 'lg']},
    corners: {control: 'inline-radio', options: ['diagonal', 'all']},
    edge: {control: 'boolean'},
  },
  render: (args) => (
    <ChamferPanel {...args} style={{maxWidth: 360}}>
      <Label>Telemetry channel online</Label>
    </ChamferPanel>
  ),
  decorators: [futuristDecorator()],
} satisfies Meta<typeof ChamferPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = {args: {size: 'sm'}};
export const Large: Story = {args: {size: 'lg'}};
export const AllCorners: Story = {args: {corners: 'all'}};
export const WithEdge: Story = {args: {edge: true}};

/** The theme contract in the story: light and dark under a non-futurist theme (the Theme toolbar picks which). */
export const OutsideFuturistTheme: Story = {
  name: 'Outside the futurist theme',
  parameters: {outsideFuturist: true},
  render: (args, ctx) => (
    <OutsideFuturist globals={ctx.globals} verdict="yes" summary={VERDICT}>
      {() => (
        <View style={{gap: 16}}>
          <ChamferPanel {...args}><Label>Without edge: the fill alone</Label></ChamferPanel>
          <ChamferPanel {...args} edge corners="all"><Label>With edge: a 1px primary stroke</Label></ChamferPanel>
        </View>
      )}
    </OutsideFuturist>
  ),
};
