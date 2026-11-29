import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {RadarChart} from '../../../components/charts/RadarChart';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {NOW, patient, serviceNames, staffName, wellness} from '../data';
import type {ClinicState} from '../state';
import {Muted} from '../ui';

export function Home() {
  const {colors, typescale, shape} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<ClinicState>();
  const next = s.visits.filter((v) => v.status !== 'cancelled' && v.status !== 'done' && v.start >= NOW).sort((a, b) => a.start.localeCompare(b.start))[0];
  const unread = s.threads.reduce((a, t) => a + t.unread, 0);
  const [demoOpen, setDemoOpen] = React.useState(true);
  const [series, setSeries] = React.useState<'now' | 'last'>('now');
  return (
    <ScreenScroll>
      {demoOpen ? (
        <Banner tone="info" title="Demo data" onDismiss={() => setDemoOpen(false)}>
          Clinic Link is a fictional demo. People, results and messages are invented and nothing here is medical advice.
        </Banner>
      ) : null}
      <Card variant="filled" style={{padding: 20, gap: 8, backgroundColor: colors.primaryContainer, borderRadius: shape.extraLarge}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onPrimaryContainer}]}>{`Hello, ${patient.first}`}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onPrimaryContainer}]}>Your care team is one tap away.</Text>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8}}>
          <Button variant="filled" size="m" icon={<Icon name="event_available" />} onPress={() => nav.select('book')}>Book a visit</Button>
          <Button variant="tonal" size="m" icon={<Icon name="chat" />} onPress={() => nav.select('messages')}>Messages</Button>
        </View>
      </Card>
      {unread > 0 ? (
        <Banner tone="info" icon="mark_email_unread" title={`${unread} unread message${unread === 1 ? '' : 's'}`} actions={[{label: 'Open messages', onPress: () => nav.select('messages')}]}>Your care team replied.</Banner>
      ) : null}
      <SectionTitle>Next visit</SectionTitle>
      {next ? (
        <AppointmentCard start={next.start} minutes={30} timeZone="UTC" client={{name: patient.name}} services={serviceNames(next.serviceIds)}
          staff={staffName(next.staffId)} status={next.status} onPress={() => nav.push({screen: 'visit', params: {id: next.id}, title: 'Visit details'})} />
      ) : (
        <Muted>No upcoming visits. Book one to get started.</Muted>
      )}
      <SectionTitle>Weekly check-in</SectionTitle>
      <Card variant="outlined" style={{padding: 16, gap: 12, alignItems: 'center'}}>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Chip variant="filter" label="This week" selected={series === 'now'} onPress={() => setSeries('now')} />
          <Chip variant="filter" label="Last week" selected={series === 'last'} onPress={() => setSeries('last')} />
        </View>
        <RadarChart axes={wellness.axes} max={10} size={240} title="Wellness self-check, demo scores" series={[{label: series === 'now' ? 'This week' : 'Last week', data: wellness[series]}]} />
        <Muted>Scores out of 10 from your own demo check-in.</Muted>
      </Card>
      <Button variant="outlined" size="m" onPress={() => { set({filterStaff: null, tab: 'up'}); nav.select('visits'); }}>See all visits</Button>
    </ScreenScroll>
  );
}
