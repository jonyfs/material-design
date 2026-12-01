import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text, ScrollView} from '../../rn';
import {webProps} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';
import {FlexibleTopAppBar} from './FlexibleTopAppBar';
import {narrow, narrowRtl} from './storyFrames';

const leading = <IconButton size={48} accessibilityLabel="Back" icon={<Icon name="arrow_back" />} onPress={() => {}} />;
const trailing = <IconButton size={48} accessibilityLabel="Search" icon={<Icon name="search" />} onPress={() => {}} />;

const meta = {
  title: 'Navigation/FlexibleTopAppBar',
  tags: ['autodocs'],
  component: FlexibleTopAppBar,
  args: {variant: 'large', title: 'Inbox', scrollOffset: 0, leading, trailing},
  argTypes: {
    variant: {control: 'select', options: ['medium', 'large']},
    title: {control: 'text'},
    scrollOffset: {control: {type: 'range', min: 0, max: 120, step: 1}},
  },
} satisfies Meta<typeof FlexibleTopAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Medium: Story = {args: {variant: 'medium'}};
export const HalfCollapsed: Story = {args: {scrollOffset: 44}};
export const Collapsed: Story = {args: {scrollOffset: 120}};

const longTitle = 'Quarterly planning notes for the whole product team';
export const LongTitleNarrow: Story = {args: {title: longTitle}, decorators: [narrow]};
export const LongTitleNarrowRtl: Story = {args: {title: longTitle}, decorators: [narrowRtl]};

/** The real thing: a ScrollView whose `onScroll` feeds the bar. The offset control is ignored here because the scroll position owns it. */
function Scrolling(args: React.ComponentProps<typeof FlexibleTopAppBar>) {
  const {colors, typescale} = useTheme();
  const [offset, setOffset] = React.useState(0);
  return (
    <View style={{height: 480, backgroundColor: colors.surface}}>
      <FlexibleTopAppBar {...args} scrollOffset={offset} />
      <ScrollView
        {...webProps({tabIndex: 0, role: 'region', 'aria-label': 'Messages'})}
        scrollEventThrottle={16}
        onScroll={(e) => setOffset(e.nativeEvent.contentOffset.y)}>
        {Array.from({length: 24}, (_, i) => (
          <Text key={i} style={[typescale.bodyLarge, {color: colors.onSurface, padding: 16}]}>{`Message ${i + 1}`}</Text>
        ))}
      </ScrollView>
    </View>
  );
}
export const CollapsesOnScroll: Story = {render: (args) => <Scrolling {...args} />};
