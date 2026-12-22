import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Fab} from '../../../components/buttons/Fab';
import {IconButton} from '../../../components/buttons/IconButton';
import {Button} from '../../../components/buttons/Button';
import {Slider} from '../../../components/forms/Slider';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {GlassSurface} from '../../../components/futurist/GlassSurface';
import {Menu} from '../../../components/navigation/Menu';
import {Tooltip} from '../../../components/collections/Tooltip';
import {CircularProgress} from '../../../components/collections/CircularProgress';
import {ScreenScroll, Placeholder, useAppState} from '../../_shared';
import {episodeById, formatTime, skip, SPEEDS} from '../data';
import {Toast, act, type EcState} from '../ui';

export function Player() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<EcState>();
  const ep = episodeById(s.current);
  const dl = s.dl[ep.id];
  const queued = s.queue.includes(ep.id);
  return (
    <ScreenScroll maxWidth={520}>
      <Placeholder seed={`show-${ep.showId}`} height={220} radius={28} />
      <View style={{gap: 2}}>
        <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{ep.title}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{ep.show}</Text>
      </View>
      <View>
        <Slider value={s.position} min={0} max={ep.seconds} step={1} accessibilityLabel="Playback position" valueText={formatTime(s.position)} onValueChange={(v) => set({position: v})} />
        <View style={{flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{formatTime(s.position)}</Text>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>-{formatTime(ep.seconds - s.position)}</Text>
        </View>
      </View>
      <GlassSurface>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 16}}>
          <IconButton icon={<Icon name="replay" />} accessibilityLabel="Back 15 seconds" onPress={() => set({position: skip(s.position, -15, ep.seconds)})} />
          <Fab size="large" variant="primary" icon={<Icon name={s.playing ? 'pause' : 'play_arrow'} />} accessibilityLabel={s.playing ? 'Pause' : 'Play'} onPress={() => set({playing: !s.playing})} />
          <IconButton icon={<Icon name="fast_forward" />} accessibilityLabel="Forward 30 seconds" onPress={() => set({position: skip(s.position, 30, ep.seconds)})} />
        </View>
      </GlassSurface>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
        <ToggleButton variant="tonal" size="m" selected={s.loop} icon={<Icon name="repeat" />} onChange={(v) => set({loop: v})}>Repeat</ToggleButton>
        <ToggleButton variant="tonal" size="m" selected={queued} icon={<Icon name="queue_music" />} onChange={() => act.queue(set, ep.id, ep.title)}>Queue</ToggleButton>
        <Button variant="outlined" size="m" icon={<Icon name="speed" />} onPress={() => set({speedMenu: !s.speedMenu})}>{`Speed ${s.speed}x`}</Button>
        <IconButton icon={<Icon name="info" />} accessibilityLabel="About playback speed" onPress={() => set({tipOpen: !s.tipOpen})} />
      </View>
      <Tooltip open={s.tipOpen} variant="rich" subhead="Playback speed" placement="bottom" onDismiss={() => set({tipOpen: false})}
        actions={[{label: 'Reset to 1x', onPress: () => set({speed: '1', tipOpen: false})}]}>
        Faster speeds keep the pitch natural. Your choice applies to every episode.
      </Tooltip>
      <Menu open={s.speedMenu} accessibilityLabel="Playback speed" options={SPEEDS.map((v) => ({key: v, label: `${v}x`, trailing: v === s.speed ? 'Selected' : undefined}))}
        onSelect={(k) => set({speed: k, speedMenu: false})} onDismiss={() => set({speedMenu: false})} />
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        {dl ? <CircularProgress value={dl.progress / 100} size={40} accessibilityLabel={`Download ${dl.progress} percent`} /> : <Icon name="download" />}
        <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>{dl ? (dl.status === 'done' ? 'Downloaded for offline' : `Downloading, ${dl.progress}%`) : 'Not downloaded'}</Text>
        <Button variant="tonal" size="m" onPress={() => act.download(set, ep.id, ep.title)}>{dl ? 'Remove download' : 'Download'}</Button>
      </View>
      <Toast />
    </ScreenScroll>
  );
}
