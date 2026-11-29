import React from 'react';
import {Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Tabs} from '../../../components/navigation/Tabs';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {FileUpload} from '../../../components/forms/FileUpload';
import {ServiceSelect} from '../../../components/forms/ServiceSelect';
import {StaffPicker} from '../../../components/forms/StaffPicker';
import {TimeSlotPicker} from '../../../components/forms/TimeSlotPicker';
import {Select} from '../../../components/forms/Select';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {SERVICES, STAFF, SAMPLE_FILES, freeSlots, checkUpload, isoOf, dayLabel, money} from '../data';
import {Toast, type PawState} from '../ui';

function Records() {
  const [s, set] = useAppState<PawState>();
  // Uploads advance in 25 point steps while this screen is open.
  React.useEffect(() => {
    const id = setInterval(() => set((st: PawState) => (st.files.some((f) => f.status === 'uploading')
      ? {files: st.files.map((f) => (f.status === 'uploading' ? ((f.progress ?? 0) + 25 >= 100 ? {...f, status: 'done' as const, progress: 100} : {...f, progress: (f.progress ?? 0) + 25}) : f))}
      : {})), 500);
    return () => clearInterval(id);
  }, [set]);
  const pick = () => {
    const f = SAMPLE_FILES[s.fileCursor % SAMPLE_FILES.length];
    const err = checkUpload(f, 5);
    if (err) return set({fileCursor: s.fileCursor + 1, toast: `${f.name}: ${err}`});
    const fails = f.name === 'bloodwork.pdf' && !s.files.some((x) => x.name === f.name);
    set({fileCursor: s.fileCursor + 1, files: [...s.files, {key: `f${s.fileCursor}`, name: f.name, size: f.size, status: fails ? 'error' : 'uploading', progress: 0, error: fails ? 'Upload failed. Retry.' : undefined}]});
  };
  return (
    <FileUpload label="Upload records" accept=".pdf,.png,.jpg" maxSizeMB={5} multiple files={s.files} onPick={pick}
      onRemove={(k) => set({files: s.files.filter((f) => f.key !== k)})}
      onRetry={(k) => set({files: s.files.map((f) => (f.key === k ? {...f, status: 'uploading', progress: 0, error: undefined} : f))})} />
  );
}

export function Vet() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const upcoming = s.visits.filter((v) => v.status === 'scheduled' || v.status === 'confirmed').sort((a, b) => a.day - b.day);
  const past = s.visits.filter((v) => v.status === 'done' || v.status === 'cancelled').sort((a, b) => b.day - a.day);
  const list = s.visitsTab === 'upcoming' ? upcoming : past;
  const staffName = (id: string) => STAFF.find((x) => x.id === id)?.name;
  return (
    <ScreenScroll maxWidth={680}>
      <Tabs tabs={[{key: 'upcoming', label: `Upcoming (${upcoming.length})`}, {key: 'past', label: 'Past'}]} activeKey={s.visitsTab} onChange={(k) => set({visitsTab: k})} />
      {list.length ? list.map((v) => {
        const pet = s.pets.find((p) => p.id === v.petId)!;
        const svc = v.services.map((n) => SERVICES.find((x) => x.name === n)?.price ?? 0).reduce((a, b) => a + b, 0);
        return (
          <AppointmentCard key={v.id} start={isoOf(v.day, v.time)} minutes={v.minutes} client={{name: pet.name}} services={v.services} staff={staffName(v.staffId)} status={v.status} price={svc} currency="USD" timeZone="UTC" locale="en-GB"
            trailing={v.status === 'scheduled' || v.status === 'confirmed'
              ? <IconButton icon={<Icon name="event_busy" />} accessibilityLabel={`Cancel ${v.services.join(', ')} for ${pet.name}`} onPress={() => set({visits: s.visits.map((x) => (x.id === v.id ? {...x, status: 'cancelled'} : x)), toast: `Visit for ${pet.name} cancelled`})} />
              : undefined} />
        );
      }) : <EmptyState icon="event" headline={s.visitsTab === 'upcoming' ? 'No upcoming visits' : 'No past visits'} body="Book a check-up or a grooming session in a few taps."
        action={{label: 'Book a visit', onPress: () => nav.push({screen: 'book', title: 'Book a visit'})}} />}
      <Button variant="filled" size="m" icon={<Icon name="add" />} onPress={() => nav.push({screen: 'book', title: 'Book a visit'})}>Book a visit</Button>
      <SectionTitle>Records</SectionTitle>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Share vaccine cards and lab results with the clinic. PDF or images up to 5 MB.</Text>
      <Records />
      <Toast />
    </ScreenScroll>
  );
}

export function Book() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const b = s.book;
  const patch = (p: Partial<typeof b>) => set({book: {...b, error: '', ...p}});
  const day = Number(b.day);
  const booked = s.visits.filter((v) => v.status !== 'cancelled' && v.status !== 'done');
  const slots = freeSlots(booked, day, 10).map((t) => ({start: isoOf(day, t)}));
  const chosen = SERVICES.filter((x) => b.services.includes(x.id));
  const minutes = chosen.reduce((n, x) => n + x.minutes, 0);
  const total = chosen.reduce((n, x) => n + x.price, 0);
  const confirm = () => {
    if (!chosen.length) return patch({error: 'Choose at least one service'});
    if (!b.time) return patch({error: 'Choose a time'});
    const pet = s.pets.find((p) => p.id === b.petId)!;
    set({visits: [...s.visits, {id: `vis${s.visits.length + 1}`, petId: b.petId, day, time: b.time.slice(11, 16), minutes, services: chosen.map((x) => x.name), staffId: b.staff ?? 'v1', status: 'scheduled'}],
      book: {...b, services: [], time: '', error: ''}, visitsTab: 'upcoming', toast: `Visit for ${pet.name} booked for ${dayLabel(day)}`});
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={600}>
      <Select label="Pet" value={b.petId} options={s.pets.map((p) => ({label: p.name, value: p.id}))} onChange={(v) => patch({petId: v})} />
      <SectionTitle>Services</SectionTitle>
      <ServiceSelect multiple showTotal currency="USD" locale="en-US" services={SERVICES} selected={b.services} onChange={(ids) => patch({services: ids})} />
      <SectionTitle>Who</SectionTitle>
      <StaffPicker staff={STAFF} selected={b.staff} onSelect={(id) => patch({staff: id})} anyLabel="Anyone" />
      <SectionTitle>When</SectionTitle>
      <Tabs tabs={[0, 1, 2, 3].map((n) => ({key: String(n), label: n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : dayLabel(n).split(',')[0] + ' ' + dayLabel(n).split(' ')[2]}))} activeKey={b.day} onChange={(k) => patch({day: k, time: ''})} />
      <TimeSlotPicker slots={slots} selected={b.time} timeZone="UTC" locale="en-GB" onSelect={(t) => patch({time: t})} />
      {b.error ? <Banner tone="error" icon="error">{b.error}</Banner> : null}
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{chosen.length ? `${minutes} min · ${money(total)}` : 'Pick a service to see the time and price.'}</Text>
      <Button variant="filled" size="m" onPress={confirm}>Confirm booking</Button>
    </ScreenScroll>
  );
}
