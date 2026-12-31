import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Avatar} from '../../../components/core/Avatar';
import {IconButton} from '../../../components/buttons/IconButton';
import {Tabs} from '../../../components/navigation/Tabs';
import {EmptyState} from '../../../components/collections/EmptyState';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {shows, episodeById, formatTime, toggleIn} from '../data';
import {Deco, Toast, act, type EcState, useFocusAfterRemoval} from '../ui';
import {EpisodeRows} from './Rows';

export function Library() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<EcState>();
  const queue = s.queue.map(episodeById);
  const history = s.played.map(episodeById);
  const rows = useFocusAfterRemoval(queue.length);
  return (
    <ScreenScroll maxWidth={760}>
      <Tabs tabs={[{key: 'subs', label: 'Subscribed'}, {key: 'queue', label: `Queue (${queue.length})`}, {key: 'history', label: 'History'}]} activeKey={s.libTab} onChange={(k) => set({libTab: k})} />
      {s.libTab === 'subs' ? (
        s.subs.length ? s.subs.map((id) => {
          const sh = shows.find((x) => x.id === id)!;
          return (
            <Card key={id} variant="outlined" style={{flexDirection: 'row', alignItems: 'center', paddingEnd: 4}}>
              <Pressable accessibilityRole="button" onPress={() => nav.push({screen: 'show', params: {id}, title: sh.name})} style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 64}}>
                <Deco><Avatar name={sh.name} size="l" shape="rounded" /></Deco>
                <View style={{flex: 1}}>
                  <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{sh.name}</Text>
                  <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{sh.host}</Text>
                </View>
              </Pressable>
              <IconButton icon={<Icon name="notifications_off" />} accessibilityLabel={`Unsubscribe from ${sh.name}`} onPress={() => set({subs: toggleIn(s.subs, id), toast: `Unsubscribed from ${sh.name}`})} />
            </Card>
          );
        }) : <EmptyState icon="podcasts" headline="No subscriptions" body="Follow a show to see its new episodes here." action={{label: 'Find shows', onPress: () => nav.select('search')}} />
      ) : null}
      {s.libTab === 'queue' ? (
        <View ref={rows.ref} style={{gap: 16}}>{queue.length ? queue.map((e, i) => (
          <SwipeableRow key={e.id} showMore moreLabel={`More actions for ${e.title}`} actions={[
            {key: 'play', label: `Play ${e.title}`, icon: 'play_arrow', onPress: () => act.play(set, e.id, e.title)},
            {key: 'remove', label: `Remove ${e.title}`, icon: 'delete', destructive: true, onPress: () => { rows.removing(i); act.queue(set, e.id, e.title); }},
          ]}>
            <View style={{padding: 16, backgroundColor: colors.surface, minHeight: 64, justifyContent: 'center'}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{e.title}</Text>
              <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{e.show} · {formatTime(e.seconds)}</Text>
            </View>
          </SwipeableRow>
        )) : <EmptyState icon="queue_music" headline="Your queue is empty" body="Add episodes from a show page and they play in order." action={{label: 'Browse new episodes', onPress: () => nav.select('home')}} />}</View>
      ) : null}
      {s.libTab === 'history' ? (
        history.length ? <EpisodeRows items={history} /> : <EmptyState icon="history" headline="Nothing played yet" body="Episodes you finish show up here." />
      ) : null}
      <Toast />
    </ScreenScroll>
  );
}
