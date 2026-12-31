import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor} from 'storybook/test';
import {Button} from '../buttons/Button';
import {View} from '../../rn';
import {Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {Hero} from './Hero';
import {rtlDirOnly} from '../../testing/rtlFrames';

function Title({children}: {children: string}) {
  const {colors, typescale} = useTheme();
  return <Text accessibilityRole="header" style={[typescale.headlineMedium, {color: colors.onPrimaryContainer}]}>{children}</Text>;
}

const meta = {
  title: 'Core/Hero',
  tags: ['autodocs'],
  component: Hero,
  args: {kind: 'collage', shapes: ['cookie9', 'clover4', 'burst', 'arch', 'sunny'], minHeight: 220, children: <Title>Northwind Studio</Title>},
  argTypes: {
    kind: {control: 'select', options: ['masthead', 'numerals', 'monogram', 'greeting', 'shelf', 'collage']},
    shapes: {control: 'object'},
    minHeight: {control: {type: 'number', min: 120, max: 400, step: 10}},
    children: {control: false},
  },
} satisfies Meta<typeof Hero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas, canvasElement}) => {
    await expect(canvas.getByRole('heading', {name: 'Northwind Studio'})).toBeVisible();
    /* The art draws once the area is measured, hidden from assistive tech. */
    await waitFor(() => expect(canvasElement.querySelector('[aria-hidden="true"] svg')).not.toBeNull());
  },
};

export const Masthead: Story = {args: {kind: 'masthead'}};
export const Numerals: Story = {args: {kind: 'numerals'}};
/* The monogram composition is rules only, so `shapes` would change nothing here. */
export const Monogram: Story = {args: {kind: 'monogram'}, parameters: {controls: {exclude: ['shapes']}}};
export const Greeting: Story = {args: {kind: 'greeting'}};
export const Shelf: Story = {args: {kind: 'shelf'}};
const mirrored = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  await waitFor(() => expect(canvasElement.querySelector('[data-testid="hero-art"] svg')).not.toBeNull());
  const art = canvasElement.querySelector('[data-testid="hero-art"]')!;
  await waitFor(() => expect(getComputedStyle(art).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)'));
};
/** In right to left the stripes and the shelf drawing mirror with the shapes (#477). */
export const MastheadRightToLeft: Story = {args: {kind: 'masthead'}, tags: ['!autodocs'], decorators: [rtlDirOnly], play: mirrored};
export const ShelfRightToLeft: Story = {...MastheadRightToLeft, args: {kind: 'shelf'}};
/* The one shape of the masthead sits at the inline end: left in right to left, right in left to right. */
const shapeSide = (hero: Element) => {
  const art = hero.querySelector('[data-testid="hero-art"]')!;
  const shape = art.parentElement!.lastElementChild!.getBoundingClientRect();
  const box = hero.getBoundingClientRect();
  return shape.left - box.left < box.right - shape.right ? 'left' : 'right';
};
const heroState = (canvas: HTMLElement) => {
  const hero = canvas.querySelector('[data-testid="hero-art"]')!.closest('[aria-hidden="true"]')!.parentElement!;
  return [getComputedStyle(hero.querySelector('[data-testid="hero-art"]')!).transform === 'none' ? 'plain' : 'mirrored', shapeSide(hero)];
};
function DirectionSwitch() {
  const [rtl, setRtl] = React.useState(false);
  return (
    <View style={{width: 400, gap: 8}}>
      <Button onPress={() => setRtl((v) => !v)}>Turn</Button>
      <View {...(rtl ? {dir: 'rtl'} : {dir: 'ltr'}) as object}><Hero kind="masthead" shapes={['circle', 'circle', 'burst']} /></View>
    </View>
  );
}
/** A parent that changes direction without resizing the hero: the stripes and the shapes turn together. */
export const DirectionChange: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: () => <DirectionSwitch />,
  play: async ({canvas, canvasElement}) => {
    await waitFor(() => expect(heroState(canvasElement)).toEqual(['plain', 'right']));
    await userEvent.click(canvas.getByRole('button', {name: 'Turn'}));
    await waitFor(() => expect(heroState(canvasElement)).toEqual(['mirrored', 'left']));
    await userEvent.click(canvas.getByRole('button', {name: 'Turn'}));
    await waitFor(() => expect(heroState(canvasElement)).toEqual(['plain', 'right']));
  },
};
/** Direction set by CSS on a plain element, which react-native-web does not read: stripes and shapes still agree. */
export const CssDirection: Story = {
  tags: ['!autodocs'],
  args: {kind: 'masthead', shapes: ['circle', 'circle', 'burst']},
  decorators: [(Story) => <div dir="rtl" style={{width: 400}}><Story /></div>],
  play: async ({canvasElement}) => {
    await waitFor(() => expect(heroState(canvasElement)).toEqual(['mirrored', 'left']));
    canvasElement.querySelector<HTMLElement>('div[dir="rtl"]')!.setAttribute('dir', 'ltr');
    await waitFor(() => expect(heroState(canvasElement)).toEqual(['plain', 'right']));
  },
};
export const Short: Story = {args: {minHeight: 140}};

/** In a dark theme the art is dimmed, so body text on top of it keeps 4.5:1. */
export const Dark: Story = {
  decorators: [(Story) => <ThemeProvider mode="dark"><Story /></ThemeProvider>],
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-hidden="true"] svg')).not.toBeNull());
    await expect(getComputedStyle(canvasElement.querySelector('[aria-hidden="true"]')!).opacity).toBe('0.6');
  },
};
