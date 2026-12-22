import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AuthLoginScreen, ChatThreadScreen, FinanceOverviewScreen, MusicPlayerScreen, SmartHomeScreen, WeatherNowScreen} from './Screens';
import {deviceOptions, screenDecorators} from './ScreenFrame';
import {expect, within} from 'storybook/test';
import {cssContrast} from '../testing/expectIconOnPill';

const meta = {
  title: 'Screens/Gallery',
  tags: ['autodocs'],
  component: AuthLoginScreen,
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
/** Web: the hourly forecast overflows a phone, so it takes keyboard focus and says what it is. */
export const WeatherNow: Story = {
  args: {device: 'compact'},
  render: (args) => <WeatherNowScreen {...args} />,
  play: async ({canvas}) => { await expect(await canvas.findByRole('region', {name: 'Hourly forecast'})).toHaveAttribute('tabindex', '0'); },
};
/** Web: the play button's glyph keeps the filled variant's tint, readable (3:1) on its container. */
export const MusicPlayer: Story = {
  render: (args) => <MusicPlayerScreen {...args} />,
  play: async ({canvasElement}) => {
    const play = await within(canvasElement).findByRole('button', {name: /^(Play|Pause)$/});
    const glyph = [...play.querySelectorAll<HTMLElement>('[aria-hidden="true"]')].find((n) => n.children.length === 0)!;
    await expect(glyph).toBeTruthy();
    const ink = getComputedStyle(glyph).color;
    await expect(cssContrast(ink, getComputedStyle(play).backgroundColor)).toBeGreaterThanOrEqual(3);
  },
};
export const ChatThread: Story = {render: (args) => <ChatThreadScreen {...args} />};
export const SmartHome: Story = {render: (args) => <SmartHomeScreen {...args} />};
export const FinanceOverview: Story = {render: (args) => <FinanceOverviewScreen {...args} />};
/** Two-pane reflow at 1280dp wide (expanded window class). */
export const ChatThreadExpanded: Story = {args: {device: 'tabletLandscape'}, render: (args) => <ChatThreadScreen {...args} />};
export const FinanceOverviewExpanded: Story = {args: {device: 'tabletLandscape'}, render: (args) => <FinanceOverviewScreen {...args} />};
export const TabletPortrait: Story = {args: {device: 'tabletPortrait'}, render: (args) => <WeatherNowScreen {...args} />};
