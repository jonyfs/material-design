import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {useTheme} from '../../theme/ThemeProvider';
import {expect, waitFor} from 'storybook/test';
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

/**
 * The stroke is centred on the path, so a path drawn on the viewBox edge loses half the stroke there.
 * The path's geometry has to sit at least half a stroke inside the SVG box on every side.
 */
async function expectStrokeInsideViewBox(canvasElement: HTMLElement) {
  await waitFor(() => expect(canvasElement.querySelector('svg path')).not.toBeNull());
  const svg = canvasElement.querySelector('svg') as SVGSVGElement;
  const path = svg.querySelector('path') as SVGPathElement;
  const sw = Number(path.getAttribute('stroke-width'));
  await expect(sw).toBeGreaterThan(0);
  const [, , vbW, vbH] = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  const b = path.getBBox();
  const half = sw / 2;
  await expect(b.x).toBeGreaterThanOrEqual(half);
  await expect(b.y).toBeGreaterThanOrEqual(half);
  await expect(b.x + b.width).toBeLessThanOrEqual(vbW - half);
  await expect(b.y + b.height).toBeLessThanOrEqual(vbH - half);
}

export const WithEdge: Story = {
  args: {edge: true},
  play: async ({canvasElement}) => expectStrokeInsideViewBox(canvasElement),
};
export const WithEdgeAllCorners: Story = {
  args: {edge: true, corners: 'all'},
  play: async ({canvasElement}) => expectStrokeInsideViewBox(canvasElement),
};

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
