import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Avatar} from '../../../components/core/Avatar';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {List, ListItem} from '../../../components/collections/List';
import {Timeline} from '../../../components/collections/Timeline';
import {Snackbar} from '../../../components/collections/Snackbar';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, type Route} from '../../_shared';
import {challenges, feed, friends, globals} from '../data';
import type {FitState} from '../state';
import {Deco, KV, Muted} from '../ui';
import {useToast} from '../toast';

export function Community() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FitState>();
  const {toast, clear} = useToast('community');
  const board = (s.board === 'friends' ? friends : globals).slice().sort((a, b) => b.week - a.week);
  const toggle = (id: string, name: string) => {
    const on = s.joined.includes(id);
    set({joined: on ? s.joined.filter((x) => x !== id) : [...s.joined, id], toast: {screen: 'community', msg: on ? `Left ${name}` : `Joined ${name}`}});
  };
  return (
    <ScreenScroll maxWidth={760}>
      <SectionTitle>Leaderboard, active minutes this week</SectionTitle>
      <View style={{flexDirection: 'row', gap: 8}}>
        <Chip variant="filter" label="Friends" selected={s.board === 'friends'} onPress={() => set({board: 'friends'})} />
        <Chip variant="filter" label="Everyone" selected={s.board === 'global'} onPress={() => set({board: 'global'})} />
      </View>
      <Card variant="outlined">
        <List>
          {board.map((p, i) => (
            <ListItem key={p.id} headline={`${i + 1}. ${p.name}`} supporting={`${p.week} min`} leading={<Deco><Avatar name={p.name} size="m" /></Deco>} />
          ))}
        </List>
      </Card>
      <SectionTitle>Challenges</SectionTitle>
      {challenges.map((c) => {
        const on = s.joined.includes(c.id);
        return (
          <Card key={c.id} variant="filled" style={{padding: 16, gap: 8}}>
            <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{c.name}</Text>
            <Muted>{`${c.goal} · ${(c.joined + (on ? 1 : 0)).toLocaleString('en-US')} joined`}</Muted>
            <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
              <Button variant={on ? 'outlined' : 'filled'} size="m" onPress={() => toggle(c.id, c.name)}>{on ? 'Leave' : 'Join'}</Button>
              <Button variant="text" size="m" onPress={() => nav.push({screen: 'challenge', params: {id: c.id}, title: c.name})}>Details</Button>
            </View>
          </Card>
        );
      })}
      <SectionTitle>Friend activity</SectionTitle>
      <Timeline events={feed} />
      <Snackbar inline open={!!toast} onDismiss={clear} action={{label: 'Dismiss', onPress: clear}}>{toast?.msg ?? ''}</Snackbar>
    </ScreenScroll>
  );
}

export function ChallengeDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<FitState>();
  const c = challenges.find((x) => x.id === route.params?.id) ?? challenges[0];
  const on = s.joined.includes(c.id);
  return (
    <ScreenScroll maxWidth={640}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{c.name}</Text>
      <View>
        <KV k="Goal" v={c.goal} />
        <KV k="Participants" v={(c.joined + (on ? 1 : 0)).toLocaleString('en-US')} />
        <KV k="Your status" v={on ? 'Joined' : 'Not joined'} />
      </View>
      <Button variant={on ? 'outlined' : 'filled'} size="m" onPress={() => set({joined: on ? s.joined.filter((x) => x !== c.id) : [...s.joined, c.id]})}>{on ? 'Leave challenge' : 'Join challenge'}</Button>
    </ScreenScroll>
  );
}
