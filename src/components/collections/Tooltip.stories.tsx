import React from 'react';
import {View, Pressable} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Button} from '../buttons/Button';
import {Tooltip, useTooltipTrigger} from './Tooltip';
import {ThemedText} from './StoryText';

const meta = {
  title: 'Collections/Tooltip',
  tags: ['autodocs'],
  component: Tooltip,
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

export const Default: Story = {render: (args) => <Demo {...args} />};
export const Plain: Story = {render: (args) => <Demo {...args} />};
export const Top: Story = {args: {placement: 'top'}, render: (args) => <Demo {...args} />};
export const Rich: Story = {
  args: {variant: 'rich', subhead: 'Favorites', children: 'Saved items appear in your library.', actions: [{label: 'Learn more'}]},
  render: (args) => <Demo {...args} />,
};
export const LongRich: Story = {
  args: {variant: 'rich', subhead: 'Why am I seeing this suggestion?', children: 'Suggestions are based on the items you saved most recently and on what people with similar libraries opened this week.', actions: [{label: 'Manage suggestions'}, {label: 'Turn off'}]},
  render: (args) => <Demo {...args} />,
};
export const LongPlain: Story = {args: {children: 'Add this item to your favorites list'}, render: (args) => <Demo {...args} />};

function WiredDemo(props: React.ComponentProps<typeof Tooltip>) {
  const {open, tooltipId, triggerProps} = useTooltipTrigger();
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Favorite" style={{padding: 12}} {...triggerProps}>
        <ThemedText>Favorite</ThemedText>
      </Pressable>
      <Tooltip {...props} open={open} id={tooltipId} />
    </View>
  );
}

/** `useTooltipTrigger`: hover and keyboard focus open the tooltip, Escape closes it, and the trigger points at it with `aria-describedby`. */
export const Wired: Story = {
  render: (args) => <WiredDemo {...args} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const trigger = c.getByRole('button', {name: 'Favorite'});
    await expect(c.queryByRole('tooltip')).toBeNull();
    await userEvent.tab();
    const tip = await c.findByRole('tooltip');
    await expect(trigger).toHaveAttribute('aria-describedby', tip.id);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('tooltip')).toBeNull());
    await userEvent.hover(trigger);
    await expect(await c.findByRole('tooltip')).toBeVisible();
  },
};
