import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {IconButton} from '../../../components/buttons/IconButton';
import {Icon} from '../../../components/core/Icon';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Chip} from '../../../components/collections/Chip';
import {List, ListItem} from '../../../components/collections/List';
import {Snackbar} from '../../../components/collections/Snackbar';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Switch} from '../../../components/forms/Switch';
import {TextField} from '../../../components/forms/TextField';
import {TimePicker} from '../../../components/expressive/TimePicker';
import {Accordion} from '../../../components/collections/Accordion';
import {ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {L, DAYS, DEVICE_BY_ID, type S, type Auto} from '../data';
import {Deco} from '../ui';

const summary = (a: Auto) => {
  const nr = L.nextRun(a, 1, 9 * 60);
  const when = !nr ? 'No days' : nr.dayOffset === 0 ? `today at ${L.fmt(nr.minutes)}` : nr.dayOffset === 1 ? `tomorrow at ${L.fmt(nr.minutes)}` : `${DAYS[(1 + nr.dayOffset) % 7]} at ${L.fmt(nr.minutes)}`;
  return a.enabled ? `Next: ${when}` : 'Paused';
};

export function Automations() {
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const clash = L.conflicts(s.autos);
  const names = (id: string) => s.autos.find((a) => a.id === id)?.name;
  return (
    <ScreenScroll maxWidth={720}>
      {clash.map(([a, b]) => <Banner key={`${a}${b}`} tone="warning" title="Two automations clash">{`${names(a)} and ${names(b)} run at the same time on the same device.`}</Banner>)}
      <View style={{flexDirection: 'row'}}>
        <Button variant="filled" size="m" onPress={() => nav.push({screen: 'automation', params: {id: 'new'}, title: 'New automation'})}>New automation</Button>
      </View>
      {s.autos.length === 0 ? (
        <EmptyState variant="empty" headline="No automations yet" body="Create one to run scenes or switch devices on a schedule." action={{label: 'New automation', onPress: () => nav.push({screen: 'automation', params: {id: 'new'}, title: 'New automation'})}} />
      ) : (
        <Card variant="outlined">
          <List>
            {s.autos.map((a) => (
              <ListItem key={a.id} headline={a.name} supporting={`${L.fmt(a.time)} · ${a.days.length === 7 ? 'Every day' : a.days.map((d) => DAYS[d]).join(', ')} · ${summary(a)}`}
                trailing={<View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}><Switch value={a.enabled} accessibilityLabel={`${a.name} enabled`} onValueChange={(v) => set({autos: s.autos.map((x) => (x.id === a.id ? {...x, enabled: v} : x))})} /><IconButton size={48} icon={<Icon name="chevron_right" />} accessibilityLabel={`Edit ${a.name}`} onPress={() => nav.push({screen: 'automation', params: {id: a.id}, title: a.name})} /></View>} />
            ))}
          </List>
        </Card>
      )}
      <Snackbar inline open={!!s.removedAuto} action={{label: 'Undo', onPress: () => s.removedAuto && set({autos: L.restoreAt(s.autos, s.removedAuto, s.removedAt), removedAuto: null})}} onDismiss={() => set({removedAuto: null})}>
        {s.removedAuto ? `${s.removedAuto.name} deleted` : ''}
      </Snackbar>
    </ScreenScroll>
  );
}

export function AutomationForm({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const id = String(route.params?.id ?? 'new');
  const existing = s.autos.find((a) => a.id === id);
  const [draft, setDraft] = React.useState<Auto>(existing ?? {id: 'new', name: '', time: 8 * 60, days: [], devices: [], enabled: true});
  const [errors, setErrors] = React.useState<string[]>([]);
  const h = Math.floor(draft.time / 60), m = draft.time % 60;
  const toggle = (list: (string | number)[], v: string | number) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const save = () => {
    const errs = L.validateAutomation(draft);
    setErrors(errs);
    if (errs.length) return;
    if (existing) set({autos: s.autos.map((a) => (a.id === id ? draft : a))});
    else { const r = L.allocId(s.autoSeq); set({autos: [...s.autos, {...draft, id: r.id}], autoSeq: r.seq}); }
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={560}>
      <TextField variant="outlined" label="Name" value={draft.name} error={errors[0] === 'Name the automation.'} errorText="Name the automation." onChangeText={(t) => setDraft({...draft, name: t})} />
      <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>{`Runs at ${L.fmt(draft.time)}`}</Text>
      <TimePicker hour={h % 12 || 12} minute={m} period={h < 12 ? 'AM' : 'PM'} mode="input" onChange={(v) => setDraft({...draft, time: L.to24(v.hour, v.period) * 60 + v.minute})} />
      <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface}]}>Days</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {DAYS.map((d, i) => <Chip key={d} variant="filter" label={d} selected={draft.days.includes(i)} onPress={() => setDraft({...draft, days: toggle(draft.days, i) as number[]})} />)}
      </View>
      <Accordion defaultOpen={['dev']} items={[{key: 'dev', title: 'Devices', supporting: `${draft.devices.length} selected`, content: (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          {L.DEVICE_LIST.map((d) => <Chip key={d.id} variant="filter" label={d.name} selected={draft.devices.includes(d.id)} onPress={() => setDraft({...draft, devices: toggle(draft.devices, d.id) as string[]})} />)}
        </View>)}]} />
      {errors.length ? <Banner tone="error">{errors[0]}</Banner> : null}
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="filled" size="m" onPress={save}>Save automation</Button>
        {existing ? <Button variant="text" size="m" onPress={() => { set({autos: s.autos.filter((a) => a.id !== id), removedAuto: existing, removedAt: s.autos.findIndex((a) => a.id === id)}); nav.back(); }}>Delete</Button> : null}
      </View>
    </ScreenScroll>
  );
}
