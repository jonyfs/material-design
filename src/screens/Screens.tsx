import React, {useState} from 'react';
import {ScrollView, Text, View} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {Avatar} from '../components/core/Avatar';
import {Card} from '../components/core/Card';
import {Divider} from '../components/core/Divider';
import {Icon} from '../components/core/Icon';
import {Button} from '../components/buttons/Button';
import {IconButton} from '../components/buttons/IconButton';
import {Chip} from '../components/collections/Chip';
import {List, ListItem} from '../components/collections/List';
import {LinearProgress} from '../components/collections/LinearProgress';
import {TextField} from '../components/forms/TextField';
import {PasswordField} from '../components/forms/PasswordField';
import {Slider} from '../components/forms/Slider';
import {Switch} from '../components/forms/Switch';
import {useScrollableBody} from '../components/useScrollableBody';
import {TopAppBar} from '../components/navigation/TopAppBar';
import {Glyph, ScreenFrame, ScreenNav, SectionLabel, Stat, row, useScreenLayout, type ScreenProps} from './ScreenFrame';

const useT = () => useTheme();

export function AuthLoginScreen({device}: ScreenProps) {
  const {colors, typescale} = useT();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  return (
    <ScreenFrame device={device}>
      <View style={{padding: 24, gap: 20, paddingTop: 56}}>
        <Icon name="lock" size={40} color={colors.primary} />
        <Text accessibilityRole="header" style={[typescale.headlineMedium, {color: colors.onSurface}]}>Welcome back</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Sign in to continue to your account.</Text>
        <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
        <PasswordField label="Password" value={pw} onChangeText={setPw} />
        <Button size="m" onPress={() => {}}>Sign in</Button>
        <Button variant="text" onPress={() => {}}>Forgot password?</Button>
        <Divider />
        <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, textAlign: 'center'}]}>Or continue with</Text>
        <Button variant="outlined" align="start" icon={<Icon name="passkey" size={18} />} onPress={() => {}}>Passkey</Button>
        <Button variant="outlined" align="start" icon={<Icon name="alternate_email" size={18} />} onPress={() => {}}>Single sign-on</Button>
      </View>
    </ScreenFrame>
  );
}

export function WeatherNowScreen({device}: ScreenProps) {
  const {colors, typescale} = useT();
  const hourly = useScrollableBody('Hourly forecast', true);
  const hours: [string, string, string][] = [['Now', 'cloud', '23'], ['3 PM', 'wb_sunny', '25'], ['4 PM', 'wb_sunny', '26'], ['5 PM', 'cloud', '24'], ['6 PM', 'rainy', '21'], ['7 PM', 'rainy', '19']];
  const days = [['Tomorrow', 'wb_sunny', '27 / 18'], ['Wednesday', 'cloud', '24 / 17'], ['Thursday', 'rainy', '20 / 15'], ['Friday', 'wb_sunny', '25 / 16']];
  return (
    <ScreenFrame device={device}>
      <TopAppBar variant="small" title="Lisbon" trailing={<IconButton icon={<Glyph name="search" />} accessibilityLabel="Search city" />} />
      <View style={{alignItems: 'center', gap: 4, paddingVertical: 16}}>
        <Icon name="cloud" size={64} color={colors.primary} />
        <Text style={[typescale.displayLarge, {color: colors.onSurface}]}>23°C</Text>
        <Text style={[typescale.bodyLarge, {color: colors.onSurfaceVariant}]}>Partly cloudy · High 26° Low 18°</Text>
      </View>
      <SectionLabel>Hourly forecast</SectionLabel>
      <ScrollView horizontal {...hourly} style={{flexGrow: 0}} showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: 20, gap: 20}}>
        {hours.map(([t, i, d]) => (
          <View key={t} style={{alignItems: 'center', gap: 6, minWidth: 48}}>
            <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{t}</Text>
            <Icon name={i} size={22} color={colors.onSurfaceVariant} />
            <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{d}°</Text>
          </View>
        ))}
      </ScrollView>
      <View style={[row.r, row.pad, {gap: 8, paddingVertical: 16}]}>
        <Stat label="Humidity" value="64%" />
        <Stat label="Wind" value="14 km/h" />
        <Stat label="UV index" value="High" />
      </View>
      <SectionLabel>Coming days</SectionLabel>
      <List>
        {days.map(([d, i, t]) => <ListItem key={d} headline={d} leading={<Glyph name={i} />} trailing={<Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{t}</Text>} />)}
      </List>
    </ScreenFrame>
  );
}

export function MusicPlayerScreen({device}: ScreenProps) {
  const {colors, typescale, shape} = useT();
  const [pos, setPos] = useState(84);
  const [playing, setPlaying] = useState(true);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const queue = [['Low Tide', 'Harbor Quartet'], ['Night Ferry', 'Sol Ensemble'], ['Paper Lanterns', 'Mira Vale']];
  return (
    <ScreenFrame device={device}>
      <TopAppBar variant="center" title="Now playing" leading={<IconButton icon={<Glyph name="keyboard_arrow_down" />} accessibilityLabel="Close player" />} />
      <View style={{alignItems: 'center', padding: 24, gap: 20}}>
        <View style={{width: '100%', maxWidth: 280, aspectRatio: 1, borderRadius: shape.extraLarge, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center'}}>
          <Icon name="album" size={120} color={colors.onPrimaryContainer} />
        </View>
        <View style={{alignSelf: 'stretch'}}>
          <Text style={[typescale.headlineSmall, {color: colors.onSurface}]}>High Tide</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Harbor Quartet</Text>
        </View>
        <View style={{alignSelf: 'stretch'}}>
          <Slider value={pos} min={0} max={238} step={1} onValueChange={setPos} accessibilityLabel="Seek" valueText={fmt(pos)} />
          <View style={[row.r, {justifyContent: 'space-between'}]}>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{fmt(pos)}</Text>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{fmt(238)}</Text>
          </View>
        </View>
        <View style={[row.r, {gap: 16}]}>
          <IconButton icon={<Glyph name="skip_previous" size={28} />} accessibilityLabel="Previous track" />
          <IconButton variant="filled" size={64} icon={<Icon name={playing ? 'pause' : 'play_arrow'} size={32} />} accessibilityLabel={playing ? 'Pause' : 'Play'} onPress={() => setPlaying(!playing)} />
          <IconButton icon={<Glyph name="skip_next" size={28} />} accessibilityLabel="Next track" />
        </View>
      </View>
      <SectionLabel>Up next</SectionLabel>
      <List>{queue.map(([t, a]) => <ListItem key={t} headline={t} supporting={a} leading={<Glyph name="music_note" />} />)}</List>
    </ScreenFrame>
  );
}

export function ChatThreadScreen({device}: ScreenProps) {
  const {colors, typescale, shape} = useT();
  const {expanded} = useScreenLayout(device);
  const msgs: [boolean, string][] = [[false, 'Hi! Confirming your appointment tomorrow at 2:15 PM. All good?'], [true, 'Perfect, confirmed!'], [false, 'Great. Bring a reference photo if you have a cut in mind.'], [true, 'I will, see you tomorrow']];
  const threads = [['Lucas Silveira', 'Great. Bring a reference photo'], ['Mira Vale', 'See you at the studio'], ['Harbor Quartet', 'Setlist is attached'], ['Sol Ensemble', 'Thanks for the update']];
  const composer = <View style={{padding: 12}}><TextField variant="outlined" label="Message" trailing={<Icon name="send" size={22} color={colors.primary} />} /></View>;
  const thread = (
    <>
      <TopAppBar variant="small" title="Lucas Silveira" leading={<Avatar name="Lucas Silveira" size="s" status="online" />} trailing={<IconButton icon={<Glyph name="call" />} accessibilityLabel="Call" />} />
      <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, textAlign: 'center', padding: 12}]}>Online now</Text>
      <View style={{paddingHorizontal: 16, gap: 8}}>
        {msgs.map(([mine, text], i) => (
          <View key={i} style={{alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', padding: 12, borderRadius: shape.large, backgroundColor: mine ? colors.primary : colors.surfaceContainerHigh}}>
            <Text style={[typescale.bodyMedium, {color: mine ? colors.onPrimary : colors.onSurface}]}>{text}</Text>
          </View>
        ))}
        <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant, alignSelf: 'flex-end'}]}>9:41 AM</Text>
      </View>
    </>
  );
  if (!expanded) return <ScreenFrame device={device} footer={composer}>{thread}</ScreenFrame>;
  // Expanded: conversation list beside the open thread, composer pinned to the bottom of the thread pane.
  return (
    <ScreenFrame device={device}>
      <View style={{flex: 1, flexDirection: 'row'}}>
        <View style={{width: 320, borderRightWidth: 1, borderRightColor: colors.outlineVariant}}>
          <TopAppBar variant="small" title="Messages" />
          <List>{threads.map(([n, m]) => <ListItem key={n} headline={n} supporting={m} leading={<Avatar name={n} size="s" />} />)}</List>
        </View>
        <View style={{flex: 1, justifyContent: 'space-between'}}>
          <View>{thread}</View>
          {composer}
        </View>
      </View>
    </ScreenFrame>
  );
}

export function SmartHomeScreen({device}: ScreenProps) {
  const {colors, typescale} = useT();
  const [lights, setLights] = useState(true);
  const [lock, setLock] = useState(true);
  const [temp, setTemp] = useState(21);
  return (
    <ScreenFrame device={device} footer={<ScreenNav active="home" items={[{key: 'home', label: 'Home', icon: 'home'}, {key: 'rooms', label: 'Rooms', icon: 'meeting_room'}, {key: 'energy', label: 'Energy', icon: 'bolt'}]} />}>
      <TopAppBar variant="large" title="My home" />
      <View style={[row.r, row.pad, {gap: 8, paddingBottom: 8, flexWrap: 'wrap'}]}>
        <Chip variant="filter" label="Living room" selected />
        <Chip variant="filter" label="Kitchen" />
        <Chip variant="filter" label="Bedroom" />
      </View>
      <View style={{padding: 20, gap: 12}}>
        <Card variant="filled" style={{padding: 16, gap: 8}}>
          <View style={[row.r, {justifyContent: 'space-between'}]}>
            <View style={[row.r, {gap: 12}]}><Icon name="lightbulb" size={24} color={colors.primary} /><Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Ceiling lights</Text></View>
            <Switch value={lights} onValueChange={setLights} accessibilityLabel="Ceiling lights" />
          </View>
        </Card>
        <Card variant="filled" style={{padding: 16, gap: 8}}>
          <View style={[row.r, {justifyContent: 'space-between'}]}>
            <View style={[row.r, {gap: 12}]}><Icon name="lock" size={24} color={colors.primary} /><Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Front door</Text></View>
            <Switch value={lock} onValueChange={setLock} accessibilityLabel="Front door locked" />
          </View>
        </Card>
        <Card variant="outlined" style={{padding: 16, gap: 8}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Thermostat · {temp}°C</Text>
          <Slider value={temp} min={16} max={28} step={1} onValueChange={setTemp} accessibilityLabel="Target temperature" />
        </Card>
      </View>
    </ScreenFrame>
  );
}

export function FinanceOverviewScreen({device}: ScreenProps) {
  const {colors, typescale} = useT();
  const {expanded} = useScreenLayout(device);
  const tx = [['Grocery market', 'Today', '-$64.20', 'shopping_cart'], ['Salary', 'Yesterday', '+$3,100.00', 'payments'], ['Streaming plan', 'Mon', '-$12.99', 'movie'], ['Train pass', 'Sun', '-$48.00', 'train']];
  const summary = (
    <View style={{padding: 20, gap: 12}}>
      <Card variant="filled" style={{padding: 20, gap: 4, backgroundColor: colors.primaryContainer}}>
        <Text style={[typescale.labelMedium, {color: colors.onPrimaryContainer}]}>Total balance</Text>
        <Text style={[typescale.displaySmall, {color: colors.onPrimaryContainer}]}>$48,230</Text>
      </Card>
      <View style={[row.r, {gap: 8}]}><Stat label="Income this month" value="$12,400" /><Stat label="Spend this month" value="$7,180" /></View>
      <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>Budget used: 58%</Text>
      <LinearProgress value={0.58} accessibilityLabel="Budget used" />
    </View>
  );
  const recent = (
    <>
      <SectionLabel>Recent transactions</SectionLabel>
      <List>{tx.map(([h, s, a, i]) => <ListItem key={h} headline={h} supporting={s} leading={<Glyph name={i} />} trailing={<Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{a}</Text>} />)}</List>
    </>
  );
  return (
    <ScreenFrame device={device} footer={<ScreenNav active="overview" items={[{key: 'overview', label: 'Overview', icon: 'dashboard'}, {key: 'cards', label: 'Cards', icon: 'credit_card'}, {key: 'activity', label: 'Activity', icon: 'receipt_long'}]} />}>
      <TopAppBar variant="small" title="Overview" />
      {expanded ? (
        <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
          <View style={{flex: 1}}>{summary}</View>
          <View style={{flex: 1.4}}>{recent}</View>
        </View>
      ) : (
        <>{summary}{recent}</>
      )}
    </ScreenFrame>
  );
}
