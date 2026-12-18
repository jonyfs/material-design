import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {MaskedField} from './MaskedField';
import {Button} from '../buttons/Button';
import {expect, userEvent, waitFor, within} from 'storybook/test';

const meta = {
  title: 'Forms/MaskedField',
  tags: ['autodocs'],
  component: MaskedField,
  args: {format: 'cpf', variant: 'outlined', showExample: true, disabled: false, required: false},
  argTypes: {
    format: {control: 'select', options: ['cpf', 'cnpj', 'cep', 'phoneBR', 'cnh', 'pis', 'tituloEleitor', 'placa', 'processoCNJ', 'boleto', 'iban', 'card', 'imei', 'isbn', 'gtin', 'zipUS', 'ssnUS', 'postcodeUK']},
    variant: {control: 'select', options: ['filled', 'outlined']},
    showExample: {control: 'boolean'},
    disabled: {control: 'boolean'},
    required: {control: 'boolean'},
  },
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? '');
    React.useEffect(() => setV(args.value ?? ''), [args.value]);
    // The field follows the value control; a format change remounts it so the old mask's text is not reread.
    return <MaskedField key={String(args.format)} {...args} value={v} onChangeText={(raw) => setV(raw)} />;
  },
} satisfies Meta<typeof MaskedField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const CNPJ: Story = {args: {format: 'cnpj', label: 'CNPJ'}};
export const PhoneBR: Story = {args: {format: 'phoneBR', label: 'Phone'}};
export const CreditCard: Story = {args: {format: 'card', label: 'Card number'}};
export const USZip: Story = {args: {format: 'zipUS', label: 'ZIP code'}};
export const WithHelperText: Story = {args: {supporting: 'Digits only'}};
export const Required: Story = {args: {required: true}};
export const Disabled: Story = {args: {disabled: true, value: '12345678909'}};

export const UKPostcode: Story = {args: {format: 'postcodeUK', label: 'Postcode'}};
export const RequiredNarrow: Story = {
  args: {format: 'card', label: 'Card number', required: true, labels: {required: 'Enter your card number'}},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};
export const IBAN: Story = {args: {format: 'iban', label: 'IBAN', value: 'DE89370400440532013000'}};

/** A parent that clears or prefills the form after mount is shown on screen, with no remount (#234). */
export const ParentReset: Story = {
  render: (args) => {
    const [v, setV] = React.useState('');
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <MaskedField {...args} value={v} onChangeText={(raw) => setV(raw)} />
        <Button variant="text" onPress={() => setV('')}>Clear form</Button>
        <Button variant="text" onPress={() => setV('12345678909')}>Prefill</Button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const input = await c.findByRole('textbox');
    await userEvent.type(input, '123');
    await expect(input).toHaveValue('123');
    await userEvent.click(c.getByRole('button', {name: 'Clear form'}));
    await waitFor(() => expect(input).toHaveValue(''));
    await userEvent.click(c.getByRole('button', {name: 'Prefill'}));
    await waitFor(() => expect(input).toHaveValue('123.456.789-09'));
  },
};
