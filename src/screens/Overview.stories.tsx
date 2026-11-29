import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Pressable, Text, View} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {AuthLoginScreen, ChatThreadScreen, FinanceOverviewScreen, MusicPlayerScreen, SmartHomeScreen, WeatherNowScreen} from './Screens';
import {EmbeddedScreens, useViewport} from './ScreenFrame';
import {DEVICES, gridColumns} from './frame-size.js';

const screens = [
  {id: 'auth-login', title: 'Auth login', Screen: AuthLoginScreen},
  {id: 'weather-now', title: 'Weather now', Screen: WeatherNowScreen},
  {id: 'music-player', title: 'Music player', Screen: MusicPlayerScreen},
  {id: 'chat-thread', title: 'Chat thread', Screen: ChatThreadScreen},
  {id: 'smart-home', title: 'Smart home', Screen: SmartHomeScreen},
  {id: 'finance-overview', title: 'Finance overview', Screen: FinanceOverviewScreen},
];

const PAD = 24;
const GAP = 24;

/** Opens the story in the Storybook manager when embedded, or in place when the iframe is opened on its own. */
function open(id: string) {
  const base = window.location.pathname.replace(/iframe\.html$/, '');
  const target = window.top && window.top !== window ? window.top : window;
  target.location.href = `${base}?path=/story/screens-gallery--${id}`;
}

function Overview() {
  const {colors, typescale, shape} = useTheme();
  const {w} = useViewport();
  // The preview wraps every story in 24dp of padding on each side.
  const inner = Math.max(240, w - 4 * PAD);
  const cols = gridColumns(inner);
  const cardW = Math.floor((inner - GAP * (cols - 1)) / cols);
  const scale = Math.min(1, (cardW - 2) / DEVICES.compact.width);
  return (
    <View {...({role: 'main'} as any)} style={{gap: 16}}>
      <Text {...({role: "heading", "aria-level": 1} as any)} style={[typescale.headlineSmall, {color: colors.onSurface}]}>Screens gallery</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Full-page examples built from the library. Select one to open it at full size.</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: GAP}}>
        {screens.map(({id, title, Screen}) => (
          <Pressable key={id} accessibilityRole="link" onPress={() => open(id)} style={{width: cardW, gap: 8}}>
            <View
              style={{width: cardW, height: DEVICES.compact.height * scale + 2, overflow: 'hidden', borderRadius: shape.large, borderWidth: 1, borderColor: colors.outlineVariant}}
              ref={(el: any) => el?.setAttribute?.('inert', '')}>
              <View style={{width: DEVICES.compact.width, height: DEVICES.compact.height, transform: [{scale}], transformOrigin: 'top left'} as any}>
                <EmbeddedScreens><Screen device="compact" /></EmbeddedScreens>
              </View>
            </View>
            <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{title}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const meta = {
  title: 'Screens/Overview',
  component: Overview,
  tags: ['autodocs'],
  parameters: {layout: 'fullscreen', docs: {story: {inline: false, iframeHeight: 720}}},
} satisfies Meta<typeof Overview>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Responsive grid of every screen: 1 column on phones up to 4 on wide desktops. */
export const Default: Story = {};
