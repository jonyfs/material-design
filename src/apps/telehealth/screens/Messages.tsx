import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Badge} from '../../../components/core/Badge';
import {Button} from '../../../components/buttons/Button';
import {List, ListItem} from '../../../components/collections/List';
import {Card} from '../../../components/core/Card';
import {TextField} from '../../../components/forms/TextField';
import {ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {staffName} from '../data';
import type {ClinicState} from '../state';
import {Deco} from '../ui';

export function Messages() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<ClinicState>();
  return (
    <ScreenScroll maxWidth={720}>
      <Card variant="outlined">
        <List>
          {s.threads.map((t) => {
            const last = t.messages[t.messages.length - 1];
            return (
              <ListItem key={t.id} headline={staffName(t.staffId)} supporting={last.text}
                leading={<Deco><Avatar name={staffName(t.staffId)} size="m" /></Deco>}
                trailing={t.unread ? <Badge count={t.unread} label="unread" /> : undefined}
                onPress={() => {
                  set({threads: s.threads.map((x) => (x.id === t.id ? {...x, unread: 0} : x))});
                  nav.push({screen: 'thread', params: {id: t.id}, title: staffName(t.staffId)});
                }} />
            );
          })}
        </List>
      </Card>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Demo conversations. Do not use for real medical questions.</Text>
    </ScreenScroll>
  );
}

export function Thread({route}: {route: Route}) {
  const {colors, typescale, shape} = useTheme();
  const [s, set] = useAppState<ClinicState>();
  const t = s.threads.find((x) => x.id === route.params?.id) ?? s.threads[0];
  const [draft, setDraft] = React.useState('');
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    set({threads: s.threads.map((x) => (x.id === t.id ? {...x, messages: [...x.messages, {from: 'me' as const, text}, {from: 'them' as const, text: 'Thanks. This is an automatic demo reply.'}]} : x))});
    setDraft('');
  };
  return (
    <ScreenScroll maxWidth={640}>
      <View style={{gap: 8}}>
        {t.messages.map((m, i) => (
          <View key={i} style={{alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start', maxWidth: '85%', padding: 12, borderRadius: shape.large,
            backgroundColor: m.from === 'me' ? colors.primaryContainer : colors.surfaceContainerHigh}}>
            <Text style={[typescale.bodyMedium, {color: m.from === 'me' ? colors.onPrimaryContainer : colors.onSurface}]}>{m.text}</Text>
          </View>
        ))}
      </View>
      <TextField variant="outlined" label="Message" value={draft} onChangeText={setDraft} onSubmitEditing={send} />
      <Button variant="filled" size="m" disabled={!draft.trim()} onPress={send}>Send</Button>
    </ScreenScroll>
  );
}
