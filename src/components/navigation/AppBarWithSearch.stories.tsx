import React from 'react';
import {expect, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {AppBarWithSearch, ExpandedFullScreenSearchBar} from './AppBarWithSearch';
import {withHardwareBack} from '../../testing/hardwareBack';
import {InDialog, expectBackClosesInnerFirst, expectEscapeGestureCloses} from '../../testing/menuInDialog';
import {narrow, narrowRtl} from './storyFrames';

const trailing = <IconButton size={48} accessibilityLabel="Account" icon={<Icon name="account_circle" />} onPress={() => {}} />;
import {expectStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Navigation/AppBarWithSearch',
  tags: ['autodocs'],
  component: AppBarWithSearch,
  args: {placeholder: 'Search mail', query: '', trailing},
  argTypes: {placeholder: {control: 'text'}, query: {control: 'text'}, onExpand: {action: 'expand'}},
} satisfies Meta<typeof AppBarWithSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithQuery: Story = {args: {query: 'quarterly planning'}};
export const LongPlaceholderNarrow: Story = {args: {placeholder: 'Search every conversation, attachment and label in your account'}, decorators: [narrow]};
export const NarrowRtl: Story = {decorators: [narrowRtl]};

const all = ['Quarterly planning', 'Quarterly review notes', 'Travel receipts', 'Team offsite'];

/** Pill and expanded view wired together. `open` is a control; the pill and the Escape/back button change it too, and a control edit wins on the next change. */
function Flow(args: React.ComponentProps<typeof AppBarWithSearch> & {open?: boolean}) {
  const {colors, typescale} = useTheme();
  const [open, setOpen] = React.useState(!!args.open);
  const [q, setQ] = React.useState(args.query ?? '');
  React.useEffect(() => setOpen(!!args.open), [args.open]);
  React.useEffect(() => setQ(args.query ?? ''), [args.query]);
  const results = all.filter((r) => r.toLowerCase().includes(q.toLowerCase()));
  return (
    <View style={{height: 420, backgroundColor: colors.surface}}>
      <AppBarWithSearch {...args} query={q} onExpand={() => setOpen(true)} />
      <ExpandedFullScreenSearchBar open={open} query={q} onQueryChange={setQ} onClose={() => setOpen(false)} placeholder={args.placeholder}>
        {results.length ? results.map((r) => (
          <Text key={r} style={[typescale.bodyLarge, {color: colors.onSurface, padding: 16}]}>{r}</Text>
        )) : <Text style={[typescale.bodyLarge, {color: colors.onSurfaceVariant, padding: 16}]}>No results</Text>}
      </ExpandedFullScreenSearchBar>
    </View>
  );
}

type FlowArgs = React.ComponentProps<typeof AppBarWithSearch> & {open?: boolean};
const flowArgTypes = {open: {control: 'boolean'}, placeholder: {control: 'text'}, query: {control: 'text'}} as const;

export const Interactive: StoryObj<FlowArgs> = {
  args: {placeholder: 'Search mail', query: '', trailing, open: false},
  argTypes: flowArgTypes,
  render: (args) => <Flow {...args} />,
};
export const Expanded: StoryObj<FlowArgs> = {
  args: {placeholder: 'Search mail', query: '', trailing, open: true},
  argTypes: flowArgTypes,
  render: (args) => <Flow {...args} />,
};

/** Android's back closes the expanded search, and only that: the Dialog around it stays until the next press. */
export const HardwareBackClosesSearch: StoryObj<FlowArgs> = {
  parameters: {controls: {disable: true}},
  beforeEach: withHardwareBack,
  render: () => <InDialog>{(open, close) => <ExpandedFullScreenSearchBar open={open} onClose={close} />}</InDialog>,
  play: ({canvasElement}) => expectBackClosesInnerFirst(canvasElement, {role: 'dialog', name: 'Search'}),
};

/** VoiceOver's escape gesture closes the expanded search, as Escape does. */
export const EscapeGesture: StoryObj<FlowArgs> = {
  parameters: {controls: {disable: true}},
  render: () => <InDialog>{(open, close) => <ExpandedFullScreenSearchBar open={open} onClose={close} />}</InDialog>,
  play: ({canvasElement}) => expectEscapeGestureCloses(canvasElement, {role: 'dialog', name: 'Search'}),
};

/** Web: the search pill shows hover, keyboard focus with the ring, and pressed (light and dark). */
export const PillStateLayers: Story = {
  play: async ({canvas}) => {
    await expectStateLayers(await canvas.findByRole('button', {name: 'Search mail'}));
  },
};
export const PillStateLayersDark: Story = {...PillStateLayers, globals: {mode: 'dark'}};

function LargeType({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, typescale: {...theme.typescale, bodyLarge: {...theme.typescale.bodyLarge, fontSize: 22, lineHeight: 32}}}}>{children}</ThemeContext.Provider>;
}
/** The expanded search field takes its type from the theme's `bodyLarge` (22/32 here). */
export const ThemeTypeScaleInput: StoryObj<FlowArgs> = {
  ...Expanded,
  tags: ['!autodocs'],
  decorators: [(Story) => <LargeType><Story /></LargeType>],
  play: async ({canvasElement}) => {
    const input = getComputedStyle(await within(canvasElement).findByRole('textbox'));
    await expect(input.fontSize).toBe('22px');
    await expect(input.lineHeight).toBe('32px');
  },
};

function CaretTheme({children}: {children: React.ReactNode}) {
  const base = useTheme();
  return <ThemeContext.Provider value={{...base, colors: {...base.colors, primary: '#123456'}}}>{children}</ThemeContext.Provider>;
}

/** The caret is the primary colour on the web too, where react-native-web ignores `cursorColor`. */
export const PrimaryCaret: StoryObj = {
  render: () => <CaretTheme><ExpandedFullScreenSearchBar open /></CaretTheme>,
  play: async ({canvas}) => {
    const input = await canvas.findByRole('textbox');
    await expect(getComputedStyle(input).caretColor).toBe('rgb(18, 52, 86)');
  },
};
