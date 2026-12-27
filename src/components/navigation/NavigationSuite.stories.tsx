import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {NavigationSuite} from './NavigationSuite';
import {expect} from 'storybook/test';

const destinations = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />},
  {key: 'search', label: 'Search', icon: <Icon name="search" />},
  {key: 'library', label: 'Library', icon: <Icon name="library_books" />},
  {key: 'profile', label: 'Profile', icon: <Icon name="person" />},
];

const meta = {
  title: 'Navigation/NavigationSuite',
  tags: ['autodocs'],
  component: NavigationSuite,
  args: {destinations, activeKey: 'home', width: 390, height: 560, drawerWhenExpanded: false, drawerHeadline: 'Mail'},
  argTypes: {
    width: {control: {type: 'range', min: 320, max: 1280, step: 10}},
    height: {control: {type: 'range', min: 360, max: 960, step: 10}},
    drawerWhenExpanded: {control: 'boolean'},
    activeKey: {control: 'select', options: destinations.map((d) => d.key)},
    onChange: {action: 'change'},
  },
} satisfies Meta<typeof NavigationSuite>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The frame takes the same width and height as the controls, so the picture and the decision agree. The selection is local and resyncs from `activeKey`. */
function Frame(args: React.ComponentProps<typeof NavigationSuite>) {
  const {colors, typescale} = useTheme();
  const [key, setKey] = React.useState(args.activeKey);
  React.useEffect(() => setKey(args.activeKey), [args.activeKey]);
  return (
    <View style={{width: args.width, height: args.height, maxWidth: '100%', borderWidth: 1, borderColor: colors.outlineVariant}}>
      <NavigationSuite {...args} activeKey={key} onChange={(k) => { setKey(k); args.onChange?.(k); }}>
        <View style={{padding: 16}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{destinations.find((d) => d.key === key)?.label}</Text>
        </View>
      </NavigationSuite>
    </View>
  );
}

export const Default: Story = {render: (args) => <Frame {...args} />};
export const Rail: Story = {args: {width: 720}, render: (args) => <Frame {...args} />};
export const Drawer: Story = {args: {width: 1100, drawerWhenExpanded: true}, render: (args) => <Frame {...args} />};
export const LandscapePhone: Story = {args: {width: 800, height: 400}, render: (args) => <Frame {...args} />};
export const NarrowRtl: Story = {
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
  args: {width: 720},
  render: (args) => <Frame {...args} />,
};

/* `accessibilityLabel` names the navigation landmark in each of the three forms, so a page with a second navigation can tell them apart. */
const named = (args: Story['args']): Story => ({
  args: {...args, accessibilityLabel: 'Mail sections'},
  render: (a) => <Frame {...a} />,
  play: async ({canvas}) => {
    await expect(await canvas.findByRole('navigation', {name: 'Mail sections'})).toBeVisible();
  },
});
export const NamedBar: Story = named({});
export const NamedRail: Story = named({width: 720});
export const NamedDrawer: Story = named({width: 1100, drawerWhenExpanded: true});
