import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {TextField} from '../../../components/forms/TextField';
import {Chip} from '../../../components/collections/Chip';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, useAppState, countLabel} from '../../_shared';
import {TOPICS, me, dayLabel} from '../data';
import {Deco, Toast, type PawState} from '../ui';

export function Community() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<PawState>();
  const posts = s.posts.filter((p) => s.topic === 'All' || p.topic === s.topic);
  const post = () => {
    const text = s.postText.trim();
    if (text.length < 5) return set({postError: 'Write at least 5 characters before posting'});
    set({posts: [{id: `po${s.posts.length + 1}`, author: me.name, topic: s.topic === 'All' ? 'Dogs' : s.topic, text, day: 0, likes: 0, liked: false, replies: 0}, ...s.posts], postText: '', postError: '', toast: 'Posted to the community'});
  };
  return (
    <ScreenScroll maxWidth={680}>
      {s.guideBanner ? (
        <Banner tone="info" icon="volunteer_activism" title="Be kind" onDismiss={() => set({guideBanner: false})}>Share what worked for you. For anything urgent, call your vet instead of asking here.</Banner>
      ) : null}
      <TextField variant="outlined" label="Share something" value={s.postText} multiline error={!!s.postError} errorText={s.postError} onChangeText={(v) => set({postText: v, postError: ''})} />
      <Button variant="filled" size="m" onPress={post}>Post</Button>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {['All', ...TOPICS].map((t) => <Chip key={t} variant="filter" label={t} selected={s.topic === t} onPress={() => set({topic: t})} />)}
      </View>
      <SectionTitle>Latest</SectionTitle>
      {posts.length ? posts.map((p) => (
        <Card key={p.id} variant="outlined" style={{padding: 16, gap: 8}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <Deco><Avatar name={p.author} size="m" /></Deco>
            <View style={{flex: 1}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{p.author}</Text>
              <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{p.topic} · {dayLabel(p.day)}</Text>
            </View>
          </View>
          <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{p.text}</Text>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
            <IconButton icon={<Icon name="favorite" filled={p.liked} />} accessibilityLabel={p.liked ? `Unlike post by ${p.author}` : `Like post by ${p.author}`}
              onPress={() => set({posts: s.posts.map((x) => (x.id === p.id ? {...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1)} : x))})} />
            <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{countLabel(p.likes, 'like')} · {p.replies} replies</Text>
          </View>
        </Card>
      )) : <EmptyState icon="forum" headline="No posts in this topic" body="Be the first to share something." />}
      <Toast />
    </ScreenScroll>
  );
}
