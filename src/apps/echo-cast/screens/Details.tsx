import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {episodeById, showById, episodes, formatTime, toggleIn} from '../data';
import {Toast, act, type EcState} from '../ui';
import {EpisodeRows} from './Rows';

export function EpisodeDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<EcState>();
  const e = episodeById(String(route.params?.id));
  return (
    <ScreenScroll maxWidth={560}>
      <Placeholder seed={`show-${e.showId}`} height={150} />
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{e.title}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{e.show} · {f.formatDay(f.daysFromAnchor(e.day))} · {formatTime(e.seconds)}</Text>
      <Button variant="filled" size="m" icon={<Icon name="play_arrow" />} onPress={() => { act.play(set, e.id, e.title); nav.select('player'); }}>Play episode</Button>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" onPress={() => act.queue(set, e.id, e.title)}>{s.queue.includes(e.id) ? 'Remove from queue' : 'Add to queue'}</Button>
        <Button variant="tonal" size="m" onPress={() => act.download(set, e.id, e.title)}>{s.dl[e.id] ? 'Remove download' : 'Download'}</Button>
      </View>
      <Divider />
      <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{e.blurb}</Text>
      <Toast />
    </ScreenScroll>
  );
}

export function ShowDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<EcState>();
  const sh = showById(String(route.params?.id));
  const on = s.subs.includes(sh.id);
  return (
    <ScreenScroll maxWidth={640}>
      <Placeholder seed={`show-${sh.id}`} height={140} />
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{sh.name}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Hosted by {sh.host}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{sh.blurb}</Text>
      <Button variant={on ? 'outlined' : 'filled'} size="m" icon={<Icon name={on ? 'check' : 'add'} />}
        onPress={() => set({subs: toggleIn(s.subs, sh.id), toast: on ? `Unsubscribed from ${sh.name}` : `Subscribed to ${sh.name}`})}>{on ? 'Subscribed' : 'Subscribe'}</Button>
      <SectionTitle>Episodes</SectionTitle>
      <EpisodeRows items={episodes.filter((e) => e.showId === sh.id)} />
      <Toast />
    </ScreenScroll>
  );
}
