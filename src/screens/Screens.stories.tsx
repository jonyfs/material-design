import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AuthLoginScreen, ChatThreadScreen, FinanceOverviewScreen, MusicPlayerScreen, SmartHomeScreen, WeatherNowScreen} from './Screens';
import {deviceOptions, screenDecorators} from './ScreenFrame';

const meta = {
  title: 'Screens/Gallery',
  component: AuthLoginScreen,
  tags: ['autodocs'],
  args: {device: 'auto'},
  argTypes: {
    device: {
      control: 'select',
      options: deviceOptions,
      description: 'Frame preset. auto: full-bleed below 600dp, otherwise a centered compact phone. The frame scales down to fit, never up.',
    },
  },
  parameters: {layout: 'fullscreen', docs: {story: {inline: false, iframeHeight: 720}}},
  decorators: screenDecorators,
} satisfies Meta<typeof AuthLoginScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AuthLogin: Story = {};
export const WeatherNow: Story = {render: (args) => <WeatherNowScreen {...args} />};
export const MusicPlayer: Story = {render: (args) => <MusicPlayerScreen {...args} />};
export const ChatThread: Story = {render: (args) => <ChatThreadScreen {...args} />};
export const SmartHome: Story = {render: (args) => <SmartHomeScreen {...args} />};
export const FinanceOverview: Story = {render: (args) => <FinanceOverviewScreen {...args} />};
/** Two-pane reflow at 1280dp wide (expanded window class). */
export const ChatThreadExpanded: Story = {args: {device: 'tabletLandscape'}, render: (args) => <ChatThreadScreen {...args} />};
export const FinanceOverviewExpanded: Story = {args: {device: 'tabletLandscape'}, render: (args) => <FinanceOverviewScreen {...args} />};
export const TabletPortrait: Story = {args: {device: 'tabletPortrait'}, render: (args) => <WeatherNowScreen {...args} />};
