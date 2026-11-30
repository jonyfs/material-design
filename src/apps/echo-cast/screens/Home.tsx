import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Carousel} from '../../../components/expressive/Carousel';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState} from '../../_shared';
import {shows, latest, episodeById, formatTime} from '../data';
import {Toast, Wavy, type EcState} from '../ui';
import {EpisodeRows} from './Rows';

export function Home() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<EcState>();
  const ep = episodeById(s.current);
  return (
    <ScreenScroll maxWidth={760}>
      <SectionTitle>Shows for you</SectionTitle>
      <Carousel variant="multi-browse" label="Shows for you"
        items={shows.map((sh) => ({key: sh.id, label: sh.name, supporting: sh.topic, media: <Placeholder seed={`show-${sh.id}`} height={130} radius={0} />}))}
        onSelect={(it) => nav.push({screen: 'show', params: {id: String(it.key)}, title: String(it.label)})} />
      <SectionTitle>Continue listening</SectionTitle>
      <Card variant="filled" style={{padding: 16, gap: 8, backgroundColor: colors.primaryContainer}}>
        <Text style={[typescale.titleMedium, {color: colors.onPrimaryContainer}]}>{ep.title}</Text>
        <Text style={[typescale.bodySmall, {color: colors.onPrimaryContainer}]}>{ep.show} · {formatTime(s.position)} of {formatTime(ep.seconds)}</Text>
        <Wavy value={s.position / ep.seconds} label={`Progress of ${ep.title}`} />
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <IconButton variant="filled" icon={<Icon name={s.playing ? 'pause' : 'play_arrow'} />} accessibilityLabel={s.playing ? 'Pause' : 'Play'} onPress={() => set({playing: !s.playing})} />
          <Button variant="tonal" size="m" onPress={() => nav.select('player')}>Open player</Button>
        </View>
      </Card>
      <SectionTitle>New episodes</SectionTitle>
      <EpisodeRows items={latest} />
      <Toast />
    </ScreenScroll>
  );
}
