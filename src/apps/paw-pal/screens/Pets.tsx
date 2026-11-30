import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Fab} from '../../../components/buttons/Fab';
import {Icon} from '../../../components/core/Icon';
import {Banner} from '../../../components/collections/Banner';
import {Timeline} from '../../../components/collections/Timeline';
import {MaterialShape} from '../../../components/expressive/MaterialShape';
import {ColorSwatchPicker} from '../../../components/forms/ColorSwatchPicker';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {ScreenScroll, Grid, SectionTitle, useAppNav, useAppState, type Route} from '../../_shared';
import {SWATCHES, SPECIES, ageLabel, vaccineStatus, dayLabel, type Pet} from '../data';
import {Deco, Toast, type PawState} from '../ui';

function PetShape({pet, size = 56}: {pet: Pet; size?: number}) {
  return <Deco><MaterialShape name={pet.shape} size={size} color={pet.color} /></Deco>;
}

export function Pets() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s] = useAppState<PawState>();
  const alerts = s.pets.flatMap((p) => p.vaccines.map((v) => ({p, v, st: vaccineStatus(v.last, v.interval, 0)}))).filter((x) => x.st.status !== 'ok');
  return (
    <View style={{flex: 1}}>
    <ScreenScroll maxWidth={880}>
      {alerts.length ? (
        <Banner tone={alerts.some((a) => a.st.status === 'overdue') ? 'error' : 'warning'} title={`${alerts.length} ${alerts.length === 1 ? 'vaccine needs' : 'vaccines need'} attention`}
          actions={[{label: 'Book a visit', onPress: () => nav.select('vet')}]}>
          {alerts.map((a) => `${a.p.name}: ${a.v.name} ${a.st.status === 'overdue' ? 'is overdue' : `is due in ${a.st.daysLeft} days`}`).join('. ')}.
        </Banner>
      ) : null}
      <SectionTitle>Your pets</SectionTitle>
      <Grid minItem={240}>
        {s.pets.map((p) => (
          <Card key={p.id} variant="outlined">
            <Pressable accessibilityRole="button" onPress={() => nav.push({screen: 'pet', params: {id: p.id}, title: p.name})} style={{flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, minHeight: 88}}>
              <PetShape pet={p} />
              <View style={{flex: 1}}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{p.name}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{p.species}{p.breed ? ` · ${p.breed}` : ''}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{ageLabel(p.months)}{p.kg ? ` · ${p.kg} kg` : ''}</Text>
              </View>
            </Pressable>
          </Card>
        ))}
      </Grid>
      <Toast />
      <View style={{height: 72}} />
    </ScreenScroll>
    {/* The action lives in the screen, not in the shell fab: the shell hides its fab while a screen is open, which
        would remove the element that should get focus back. This one stays mounted (the section is only hidden). */}
    <Fab variant="primary" icon={<Icon name="add" />} accessibilityLabel="Add pet" style={{position: 'absolute', end: 16, bottom: 16}} onPress={() => nav.push({screen: 'addpet', title: 'New pet'})} />
    </View>
  );
}

export function PetDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const p = s.pets.find((x) => x.id === route.params?.id) ?? s.pets[0];
  const update = (patch: Partial<Pet>) => set({pets: s.pets.map((x) => (x.id === p.id ? {...x, ...patch} : x))});
  return (
    <ScreenScroll maxWidth={600}>
      <View style={{alignItems: 'center', gap: 4}}>
        <PetShape pet={p} size={96} />
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{p.name}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{[p.species, p.breed, ageLabel(p.months), p.kg ? `${p.kg} kg` : ''].filter(Boolean).join(' · ')}</Text>
      </View>
      <ColorSwatchPicker label="Tag color" swatches={SWATCHES} value={p.color} onChange={(v) => { update({color: v}); set({toast: `${p.name} tag color changed`}); }} />
      <SectionTitle>Vaccines</SectionTitle>
      {p.vaccines.map((v) => {
        const st = vaccineStatus(v.last, v.interval, 0);
        return (
          <Card key={v.name} variant="outlined" style={{padding: 12, gap: 2}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{v.name}</Text>
            <Text style={[typescale.bodySmall, {color: st.status === 'overdue' ? colors.error : colors.onSurfaceVariant}]}>
              {st.status === 'overdue' ? `Overdue since ${dayLabel(st.due)}` : `Next due ${dayLabel(st.due)} (${st.daysLeft} days)`}
            </Text>
          </Card>
        );
      })}
      <Button variant="filled" size="m" onPress={() => { set({book: {...s.book, petId: p.id}}); nav.select('vet'); nav.push({screen: 'book', title: `Book for ${p.name}`}); }}>Book a visit</Button>
      <SectionTitle>Health history</SectionTitle>
      <Timeline events={[...p.history].sort((a, b) => b.day - a.day).map((h, i) => ({key: String(i), title: h.title, time: dayLabel(h.day), body: h.body, status: 'done' as const}))} />
      <Toast />
    </ScreenScroll>
  );
}

export function AddPet() {
  const {typescale, colors} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const d = s.petDraft;
  const patch = (p: Partial<typeof d>) => set({petDraft: {...d, error: '', ...p}});
  const save = () => {
    const months = Number(d.months);
    if (d.name.trim().length < 2) return set({petDraft: {...d, error: 'Enter a name with at least 2 letters'}});
    if (!(months > 0 && months < 400)) return set({petDraft: {...d, error: 'Enter the age in months, for example 18'}});
    const pet: Pet = {id: `pet-${s.pets.length + 1}`, name: d.name.trim(), species: d.species, breed: '', months, kg: 0, color: d.color, shape: 'flower', vaccines: [], history: []};
    set({pets: [...s.pets, pet], petDraft: {name: '', species: 'Dog', color: SWATCHES[0].value, months: '', error: ''}, toast: `${pet.name} added`});
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={520}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Tell us the basics. You can add vaccines and visits later.</Text>
      <TextField variant="outlined" label="Name" value={d.name} onChangeText={(v) => patch({name: v})} />
      <Select label="Species" value={d.species} options={SPECIES.map((x) => ({label: x, value: x}))} onChange={(v) => patch({species: v})} />
      <TextField variant="outlined" label="Age in months" value={d.months} keyboardType="number-pad" error={!!d.error} errorText={d.error} onChangeText={(v) => patch({months: v})} />
      <ColorSwatchPicker label="Tag color" swatches={SWATCHES} value={d.color} onChange={(v) => patch({color: v})} />
      <Button variant="filled" size="m" onPress={save}>Save pet</Button>
    </ScreenScroll>
  );
}
