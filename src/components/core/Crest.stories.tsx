import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {SHAPE_NAMES} from '../expressive/MaterialShape';
import {Crest} from './Crest';

const meta = {
  title: 'Core/Crest',
  tags: ['autodocs'],
  component: Crest,
  args: {code: 'NW', seed: '#6750A4', shapes: ['cookie9', 'clover4', 'burst'], shapeIndex: 0, size: 56},
  argTypes: {
    code: {control: 'text'},
    seed: {control: 'color'},
    shapes: {control: 'object', description: `MaterialShape names, for example ${SHAPE_NAMES.slice(0, 6).join(', ')}`},
    shapeIndex: {control: {type: 'number', min: 0, step: 1}},
    size: {control: {type: 'number', min: 24, max: 160, step: 4}},
    accessibilityLabel: {control: 'text'},
  },
} satisfies Meta<typeof Crest>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas}) => {
    await expect(canvas.getByText('NW').closest('[aria-hidden="true"]')).not.toBeNull();
  },
};

/** Alone, with no name written beside it. */
export const Labelled: Story = {
  args: {accessibilityLabel: 'Northwind'},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('img', {name: 'Northwind'})).toBeVisible();
  },
};

/** The code is black or white by the luminance of the seed. */
export const LightSeed: Story = {
  args: {seed: '#FFD54F', code: 'SF'},
  play: async ({canvas}) => {
    await expect(getComputedStyle(canvas.getByText('SF')).color).toBe('rgb(0, 0, 0)');
  },
};

/** `shapeIndex` wraps around the list, both ways. */
export const Wraps: Story = {
  parameters: {controls: {disable: true}},
  render: (args) => (
    <View style={{flexDirection: 'row', gap: 12}}>
      {[-1, 2, 5].map((i) => <Crest key={i} {...args} shapeIndex={i} />)}
    </View>
  ),
  play: async ({canvas}) => {
    const [last, ...others] = canvas.getAllByText('NW').map((code) => code.parentElement!.querySelector('svg')!.innerHTML);
    await expect(others).toEqual([last, last]);
  },
};

function Row({name}: {name: string}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{name}</Text>;
}

/** A picker of brands: the name is written, so the crest stays decorative. */
export const BesideNames: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <View style={{gap: 12}}>
      {[
        {name: 'Northwind', code: 'NW', seed: '#6750A4', shapes: ['cookie9']},
        {name: 'Harbor', code: 'HB', seed: '#006A6A', shapes: ['arch']},
        {name: 'Sunfield', code: 'SF', seed: '#FFD54F', shapes: ['sunny']},
      ].map(({name, ...brand}) => (
        <View key={name} style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
          <Crest {...brand} size={48} />
          <Row name={name} />
        </View>
      ))}
    </View>
  ),
};
