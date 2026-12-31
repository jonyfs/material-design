import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Switch} from '../../../components/forms/Switch';
import {Banner} from '../../../components/collections/Banner';
import {CircularProgress} from '../../../components/collections/CircularProgress';
import {EmptyState} from '../../../components/collections/EmptyState';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {List, ListItem} from '../../../components/collections/List';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {LoadingIndicator} from '../../../components/expressive/LoadingIndicator';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {episodeById, sizes, storageUsed, FREE_MB} from '../data';
import {Toast, act, type EcState, useFocusAfterRemoval} from '../ui';

export function Downloads() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<EcState>();
  const ids = Object.keys(s.dl);
  const rows = useFocusAfterRemoval(ids.length);
  const used = storageUsed(s.dl, sizes);
  const busy = ids.some((id) => s.dl[id].status !== 'done');
  const missing = s.queue.filter((id) => !s.dl[id]);
  const downloadQueue = () => set((st) => ({dl: {...st.dl, ...Object.fromEntries(missing.map((id) => [id, {status: 'queued' as const, progress: 0}]))}, toast: `Downloading ${missing.length} queued ${missing.length === 1 ? 'episode' : 'episodes'}`}));
  return (
    <ScreenScroll maxWidth={680}>
      <Card variant="outlined" style={{padding: 16, gap: 8}}>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
          <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>Storage</Text>
          {busy ? <LoadingIndicator size={28} /> : null}
        </View>
        <LinearProgress value={used / FREE_MB} accessibilityLabel={`${used} of ${FREE_MB} megabytes used`} />
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{used} MB used of {FREE_MB} MB</Text>
      </Card>
      <Card variant="outlined">
        <List>
          <ListItem headline="Download on Wi-Fi only" supporting="Saves your mobile data" leading={<Icon name="wifi" />}
            trailing={<Switch value={s.wifiOnly} accessibilityLabel="Download on Wi-Fi only" onValueChange={(v) => set({wifiOnly: v, toast: v ? 'Downloads wait for Wi-Fi' : 'Downloads can use mobile data'})} />} />
        </List>
      </Card>
      {!s.wifiOnly ? <Banner tone="warning" title="Mobile data allowed">Large episodes can use a lot of data. Turn Wi-Fi only back on to avoid charges.</Banner> : null}
      {missing.length ? <Button variant="tonal" size="m" icon={<Icon name="download" />} onPress={downloadQueue}>{`Download queue (${missing.length})`}</Button> : null}
      <SectionTitle>Downloaded episodes</SectionTitle>
      <View ref={rows.ref} style={{gap: 16}}>{ids.length ? ids.map((id, i) => {
        const e = episodeById(id);
        const d = s.dl[id];
        return (
          <SwipeableRow key={id} showMore moreLabel={`More actions for ${e.title}`} actions={[{key: 'remove', label: `Remove ${e.title}`, icon: 'delete', destructive: true, onPress: () => { rows.removing(i); act.download(set, id, e.title); }}]}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: colors.surface, minHeight: 72}}>
              <CircularProgress value={d.progress / 100} size={40} accessibilityLabel={`${e.title}, ${d.status === 'done' ? 'downloaded' : `${d.progress} percent`}`} />
              <View style={{flex: 1}}>
                <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{e.title}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{e.show} · {e.mb} MB · {d.status === 'done' ? 'Ready offline' : d.status === 'queued' ? 'Waiting' : 'Downloading'}</Text>
              </View>
            </View>
          </SwipeableRow>
        );
      }) : <EmptyState icon="download" headline="No downloads yet" body="Download episodes to listen without a connection." action={{label: 'Browse new episodes', onPress: () => nav.select('home')}} />}
      </View>
      <Toast />
    </ScreenScroll>
  );
}
