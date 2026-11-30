import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {List, ListItem} from '../collections/List';
import {Rtl} from '../collections/StoryText';
import {ListDetailLayout} from './ListDetailLayout';

const messages = [
  {id: 'a', from: 'Ana Ribeiro', subject: 'Quarterly planning', body: 'Here is the agenda for Thursday. Please add your topics before Wednesday noon.'},
  {id: 'b', from: 'Marcus Lee', subject: 'Design review notes', body: 'Notes from the review are attached. The three open questions are at the bottom.'},
  {id: 'c', from: 'Priya Nair', subject: 'Invoice 1042', body: 'The invoice is overdue by five days. Could you confirm the payment date?'},
  {id: 'd', from: 'Sam Okafor', subject: 'Welcome aboard', body: 'We are glad to have you. Your equipment ships on Monday.'},
];

const meta = {
  title: 'Navigation/ListDetailLayout',
  component: ListDetailLayout,
  args: {list: null, width: 390, breakpoint: 840, listWidth: 360, selected: false},
  argTypes: {
    width: {control: {type: 'range', min: 320, max: 1280, step: 10}},
    breakpoint: {control: 'number'},
    listWidth: {control: 'number'},
    selected: {control: 'boolean'},
    onBack: {action: 'back'},
  },
} satisfies Meta<typeof ListDetailLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The frame takes the same width as the control, so the picture and the decision agree. `selected` resyncs from the control. */
function Frame({initial, ...args}: React.ComponentProps<typeof ListDetailLayout> & {initial?: string}) {
  const {colors, typescale} = useTheme();
  const [id, setId] = React.useState<string | null>(initial ?? (args.selected ? 'a' : null));
  React.useEffect(() => setId(args.selected ? (initial ?? 'a') : (initial ?? null)), [args.selected, initial]);
  const open = messages.find((m) => m.id === id);
  return (
    <View style={{width: args.width, height: 460, maxWidth: '100%', borderWidth: 1, borderColor: colors.outlineVariant}}>
      <ListDetailLayout
        {...args}
        selected={!!open}
        onBack={() => { setId(null); args.onBack?.(); }}
        list={
          <List>
            {messages.map((m) => (
              <ListItem key={m.id} headline={m.subject} supporting={m.from} onPress={() => setId(m.id)} style={m.id === id ? {backgroundColor: colors.secondaryContainer} : undefined} />
            ))}
          </List>
        }
        detail={
          open ? (
            <View style={{padding: 16, gap: 8}}>
              <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{open.subject}</Text>
              <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{open.from}</Text>
              <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{open.body}</Text>
            </View>
          ) : (
            <View style={{padding: 16}}>
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Select a message to read it.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const render: Story['render'] = (args) => <Frame {...args} />;

/** Compact window (390dp): the list; open an item to see the detail with a back row. */
export const Default: Story = {render};
/** Compact with an item open: only the detail, under a back row. Focus moves to the detail. */
export const CompactDetail: Story = {args: {selected: true}, render};
/** Medium (700dp) is still one pane: M3 shows two panes only at expanded width. */
export const Medium: Story = {args: {width: 700, selected: true}, render};
/** Expanded (1000dp): list and detail side by side with a divider. */
export const Expanded: Story = {args: {width: 1000, selected: true}, render};
/** Expanded with nothing selected: the detail pane shows the caller's placeholder. */
export const ExpandedEmptyDetail: Story = {args: {width: 1000, selected: false}, render};
/** A lower breakpoint puts two panes on a 700dp window. */
export const CustomBreakpoint: Story = {args: {width: 700, breakpoint: 600, selected: true}, render};
export const RightToLeft: Story = {
  args: {width: 1000, selected: true},
  render: (args) => <Rtl><Frame {...args} /></Rtl>,
};
export const RightToLeftCompact: Story = {
  args: {width: 390, selected: true},
  render: (args) => <Rtl><Frame {...args} /></Rtl>,
};
