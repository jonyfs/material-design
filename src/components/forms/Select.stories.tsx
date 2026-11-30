import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Select} from './Select';

const options = [
  {label: 'Haircut', value: 'haircut'},
  {label: 'Coloring', value: 'coloring'},
  {label: 'Manicure', value: 'manicure'},
];

const meta = {
  title: 'Forms/Select',
  component: Select,
  args: {label: 'Service', options, disabled: false, error: false, placeholder: 'Select'},
  argTypes: {disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <Select {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The empty-state text is a prop, so an app passes its own translation instead of the built-in `Select`. */
export const CustomPlaceholder: Story = {args: {placeholder: 'Choose a service'}};
export const WithValue: Story = {args: {value: 'coloring'}};
export const WithHelperText: Story = {args: {supporting: 'Choose the service to book'}};
export const Error: Story = {args: {error: true, errorText: 'A service is required'}};
export const Disabled: Story = {args: {disabled: true, value: 'haircut'}};

export const LongOptionNarrow: Story = {
  args: {label: 'Service', value: 'long', options: [{label: 'Full colour treatment with toner, deep conditioning and blow dry', value: 'long'}, ...options]},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};
