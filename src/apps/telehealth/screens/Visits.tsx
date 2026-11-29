import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {Snackbar} from '../../../components/collections/Snackbar';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {Rating} from '../../../components/forms/Rating';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {NOW, clinicians, patient, serviceNames, staffName} from '../data';
import type {ClinicState} from '../state';
import {Muted} from '../ui';

export function Visits() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<ClinicState>();
  const upcoming = s.tab === 'up';
  const list = s.visits
    .filter((v) => (upcoming ? v.status !== 'done' && v.status !== 'cancelled' && v.start >= NOW : v.status === 'done' || v.status === 'cancelled' || v.start < NOW))
    .filter((v) => !s.filterStaff || v.staffId === s.filterStaff)
    .sort((a, b) => (upcoming ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start)));
  const restore = () => set({visits: s.visits.map((v) => (v.id === s.cancelId ? {...v, status: 'scheduled'} : v)), cancelId: null});
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={720}>
        <SegmentedButton accessibilityLabel="Visit list" segments={[{key: 'up', label: 'Upcoming'}, {key: 'past', label: 'Past'}]} selected={[s.tab]} onChange={(k) => k[0] && set({tab: k[0] as 'up' | 'past'})} />
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
          <Button variant="tonal" size="m" icon={<Icon name="filter_list" />} onPress={() => set({filterOpen: true})}>Filter</Button>
          {s.filterStaff ? <Chip variant="input" label={staffName(s.filterStaff)} onClose={() => set({filterStaff: null})} /> : null}
        </View>
        <SectionTitle>{upcoming ? 'Upcoming visits' : 'Past visits'}</SectionTitle>
        {list.length === 0 ? <Muted>{upcoming ? 'Nothing scheduled. Book a visit from the Book a Visit tab.' : 'No past visits match this filter.'}</Muted> : null}
        {list.map((v) => (
          <View key={v.id} style={{gap: 6}}>
            <AppointmentCard start={v.start} minutes={30} timeZone="UTC" client={{name: patient.name}} services={serviceNames(v.serviceIds)} staff={staffName(v.staffId)}
              status={v.status} onPress={() => nav.push({screen: 'visit', params: {id: v.id}, title: 'Visit details'})} />
            {v.status === 'done' ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4}}>
                <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>Rate this visit</Text>
                <Rating label={`Rating for visit with ${staffName(v.staffId)}`} value={s.ratings[v.id] ?? 0} onChange={(n) => set({ratings: {...s.ratings, [v.id]: n}})} />
              </View>
            ) : null}
          </View>
        ))}
        <Snackbar inline open={!!s.cancelId} action={{label: 'Undo', onPress: restore}} onDismiss={() => set({cancelId: null})}>Visit cancelled</Snackbar>
      </ScreenScroll>
      <SideSheet open={s.filterOpen} variant="modal" width={320} headline="Filter visits" onDismiss={() => set({filterOpen: false})}
        actions={<Button variant="text" size="m" onPress={() => set({filterStaff: null, filterOpen: false})}>Clear</Button>}>
        <View style={{gap: 8, paddingVertical: 8}}>
          <Muted>Show visits with</Muted>
          {clinicians.map((c) => (
            <Chip key={c.id} variant="filter" label={c.name} selected={s.filterStaff === c.id} onPress={() => set({filterStaff: s.filterStaff === c.id ? null : c.id, filterOpen: false})} />
          ))}
        </View>
      </SideSheet>
    </View>
  );
}
