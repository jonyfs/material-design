import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {TextField} from '../../../components/forms/TextField';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, type Route} from '../../_shared';
import {BASE_REVENUE, allAttendees} from '../data';
import type {GateState} from '../state';
import {Deco, KV, Muted} from '../ui';

export function Organizer() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<GateState>();
  const attendees = allAttendees(s.tickets);
  const revenue = BASE_REVENUE + s.tickets.filter((t) => t.eventId === 'e1' && t.status !== 'refunded').reduce((a, t) => a + t.paid, 0);
  const inCount = attendees.filter((a) => s.checkins[a.id]).length;
  const scan = () => {
    const code = s.scanCode.trim().toUpperCase();
    const a = attendees.find((x) => x.code === code);
    if (!code) return set({scanMsg: 'Enter a ticket code'});
    if (!a) return set({scanMsg: `No ticket with code ${code}`});
    if (s.checkins[a.id]) return set({scanMsg: `${a.name} is already checked in`});
    set({checkins: {...s.checkins, [a.id]: true}, tickets: s.tickets.map((t) => (t.id === a.id && t.status === 'valid' ? {...t, status: 'used'} : t)), scanMsg: `Checked in ${a.name}`, scanCode: ''});
  };
  return (
    <ScreenScroll maxWidth={760}>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <DataReadout label="Checked in" value={inCount} unit={`of ${attendees.length}`} accent="primary" />
        <DataReadout label="Revenue" value={`$${Math.round(revenue).toLocaleString('en-US')}`} accent="secondary" trend={{direction: 'up', label: '+12% this week'}} />
      </View>
      <LinearProgress value={inCount / attendees.length} accessibilityLabel="Check-in progress" />
      <SectionTitle>Check in by code</SectionTitle>
      <TextField variant="outlined" label="Ticket code" value={s.scanCode} autoCapitalize="characters" supporting="Use a code from the attendee list below" onChangeText={(t) => set({scanCode: t, scanMsg: null})} onSubmitEditing={scan} />
      <Button variant="filled" size="m" onPress={scan}>Check in</Button>
      <View accessibilityLiveRegion="polite"><Text style={[typescale.titleSmall, {color: s.scanMsg?.startsWith('Checked') ? colors.primary : colors.onSurfaceVariant}]}>{s.scanMsg ?? ' '}</Text></View>
      <SectionTitle>Attendees</SectionTitle>
      <SegmentedList onSelect={(i) => nav.push({screen: 'attendee', params: {id: attendees[i].id}, title: attendees[i].name})}
        items={attendees.map((a) => ({headline: a.name, supporting: `${a.tier} · ${s.checkins[a.id] ? 'Checked in' : 'Not arrived'}`, leading: <Deco><Avatar name={a.name} size="s" /></Deco>}))} />
      <Muted>Attendees are invented for this demo.</Muted>
    </ScreenScroll>
  );
}

export function AttendeeDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<GateState>();
  const a = allAttendees(s.tickets).find((x) => x.id === route.params?.id) ?? allAttendees(s.tickets)[0];
  const inn = !!s.checkins[a.id];
  return (
    <ScreenScroll maxWidth={520}>
      <View style={{alignItems: 'center', gap: 8}}>
        <Deco><Avatar name={a.name} size="xl" /></Deco>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{a.name}</Text>
        <Chip variant="assist" icon={inn ? 'check_circle' : 'schedule'} label={inn ? 'Checked in' : 'Not arrived'} />
      </View>
      <View>
        <KV k="Email" v={a.email} />
        <KV k="Ticket type" v={a.tier} />
        <KV k="Ticket code" v={a.code} />
      </View>
      <Button variant={inn ? 'outlined' : 'filled'} size="m" onPress={() => set({checkins: {...s.checkins, [a.id]: !inn}, tickets: s.tickets.map((t) => (t.id === a.id ? {...t, status: inn ? (t.status === 'used' ? 'valid' : t.status) : (t.status === 'valid' ? 'used' : t.status)} : t))})}>{inn ? 'Undo check in' : 'Check in'}</Button>
    </ScreenScroll>
  );
}
