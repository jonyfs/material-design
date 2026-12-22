import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {ServiceSelect} from './ServiceSelect';

const services = [
  {id: 'cut', name: 'Haircut', minutes: 45, price: 60, description: 'Wash, cut and finish'},
  {id: 'color', name: 'Coloring', minutes: 120, price: 180, priceFrom: true, description: 'Price depends on hair length'},
  {id: 'nails', name: 'Manicure', minutes: 30, price: 40},
];

const meta = {
  title: 'Forms/ServiceSelect',
  tags: ['autodocs'],
  component: ServiceSelect,
  args: {services, selected: ['cut'], multiple: true, currency: 'USD', locale: 'en-US', showTotal: true},
  argTypes: {multiple: {control: 'boolean'}, showTotal: {control: 'boolean'}, currency: {control: 'select', options: ['USD', 'EUR', 'BRL']}},
  render: (args) => {
    const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
    React.useEffect(() => setSel(args.selected ?? []), [args.selected]);
    return <ServiceSelect {...args} selected={sel} onChange={setSel} />;
  },
} satisfies Meta<typeof ServiceSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SingleChoice: Story = {args: {multiple: false}};
export const NoTotal: Story = {args: {showTotal: false}};
export const BrazilianReal: Story = {args: {currency: 'BRL', locale: 'pt-BR', selected: ['cut', 'color']}};
export const NothingSelected: Story = {args: {selected: []}};

/** Web: each option publishes aria-checked. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaChecked: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-checked="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-checked="false"]')).not.toBeNull();
  },
};

/** Space toggles the focused row, as Enter does (SegmentedButton and Radio already do this on the web). */
export const SpaceTogglesRow: Story = {
  args: {selected: []},
  play: async ({canvas}) => {
    const nails = canvas.getByRole('checkbox', {name: /Manicure/});
    nails.focus();
    await userEvent.keyboard(' ');
    await expect(nails).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await expect(nails).toHaveAttribute('aria-checked', 'false');
  },
};

/** Web: rows show the shared hover, focus and pressed layer, chosen or not. */
export const StateLayers: Story = {
  play: async ({canvas}) => {
    await expectStateLayers(canvas.getByRole('checkbox', {name: /Manicure/}));
    await expectStateLayers(canvas.getByRole('checkbox', {name: /Haircut/}));
  },
};
/** The same for a single choice, where the rows are radios. */
export const StateLayersSingleChoice: Story = {
  args: {multiple: false},
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: /Manicure/})),
};
