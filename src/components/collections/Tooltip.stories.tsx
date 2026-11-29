import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Tooltip} from './Tooltip';

const meta = {
  title: 'Collections/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
  args: {variant: 'plain', placement: 'bottom', children: 'Add to favorites'},
  argTypes: {
    variant: {control: 'select', options: ['plain', 'rich']},
    placement: {control: 'select', options: ['top', 'bottom', 'left', 'right']},
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: React.ComponentProps<typeof Tooltip>) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      {props.placement === 'top' && <Tooltip {...props} open={open} onDismiss={() => setOpen(false)} />}
      <Button variant="tonal" onPress={() => setOpen((o) => !o)}>Toggle tooltip</Button>
      {props.placement !== 'top' && <Tooltip {...props} open={open} onDismiss={() => setOpen(false)} />}
    </View>
  );
}

export const Plain: Story = {render: (args) => <Demo {...args} />};
export const Top: Story = {args: {placement: 'top'}, render: (args) => <Demo {...args} />};
export const Rich: Story = {
  args: {variant: 'rich', subhead: 'Favorites', children: 'Saved items appear in your library.', actions: [{label: 'Learn more'}]},
  render: (args) => <Demo {...args} />,
};
