import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AuthLoginScreen, ChatThreadScreen, FinanceOverviewScreen, MusicPlayerScreen, SmartHomeScreen, WeatherNowScreen} from './Screens';
import {screenDecorators} from './ScreenFrame';

const meta = {
  title: 'Screens/Gallery',
  component: AuthLoginScreen,
  tags: ['autodocs'],
  parameters: {layout: 'fullscreen'},
  decorators: screenDecorators,
} satisfies Meta<typeof AuthLoginScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AuthLogin: Story = {};
export const WeatherNow: Story = {render: () => <WeatherNowScreen />};
export const MusicPlayer: Story = {render: () => <MusicPlayerScreen />};
export const ChatThread: Story = {render: () => <ChatThreadScreen />};
export const SmartHome: Story = {render: () => <SmartHomeScreen />};
export const FinanceOverview: Story = {render: () => <FinanceOverviewScreen />};
