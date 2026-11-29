import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Stepper} from './Stepper';

const steps = [
  {label: 'Account', supporting: 'Email and password'},
  {label: 'Profile', supporting: 'Name and photo'},
  {label: 'Plan', supporting: 'Pick a tier'},
  {label: 'Confirm'},
];

const meta = {
  title: 'Navigation/Stepper',
  component: Stepper,
  tags: ['autodocs'],
  args: {steps, active: 1, orientation: 'horizontal'},
  argTypes: {
    orientation: {control: 'inline-radio', options: ['horizontal', 'vertical']},
    /* Zero-based index of the current step: 0 to steps.length - 1. */
    active: {control: {type: 'number', min: 0, max: steps.length - 1}},
  },
  render: (args) => {
    const [active, setActive] = React.useState(args.active);
    React.useEffect(() => setActive(args.active), [args.active]);
    return <Stepper {...args} active={active} onStepPress={setActive} />;
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};
export const Vertical: Story = {args: {orientation: 'vertical'}};
export const FirstStep: Story = {args: {active: 0}};
/** The last step is current and every earlier step shows its check. `active` is zero-based, so this is 3 of a 4-step list; the component has no "all done" state. */
export const LastStep: Story = {args: {active: steps.length - 1}};
export const WithError: Story = {
  args: {steps: steps.map((s, i) => (i === 1 ? {...s, error: true, supporting: 'Name is required'} : s)), active: 2},
};
