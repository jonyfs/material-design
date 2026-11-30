import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Accordion} from '../../../components/collections/Accordion';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {Rating} from '../../../components/forms/Rating';
import {Select} from '../../../components/forms/Select';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, type Route} from '../../_shared';
import {recipeById, scaleQty, setMeal, fmtQty, fmtDay, SLOT_LABEL, SLOTS, type Slot} from '../data';
import {Choice, Toast, type PpState} from '../ui';

export function RecipeDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PpState>();
  const r = recipeById(String(route.params?.id));
  const [servings, setServings] = React.useState(s.defaultServings);
  const [slot, setSlot] = React.useState<Slot>('dinner');
  const mine = s.ratings[r.id] ?? 0;
  const add = () => {
    set({plan: setMeal(s.plan, s.day, slot, {recipeId: r.id, servings}), toast: `${r.name} added to ${SLOT_LABEL[slot].toLowerCase()} on ${fmtDay(s.day)}`});
  };
  return (
    <ScreenScroll maxWidth={640}>
      <Breadcrumbs items={[{label: 'Recipes', onPress: nav.back}, {label: r.tags[0] ?? 'All'}, {label: r.name}]} />
      <Placeholder seed={r.id} height={150} />
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{r.name}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{r.blurb} {r.minutes} min · {r.tags.join(', ')}</Text>
      <Rating value={mine || r.rating} label={mine ? `Your rating: ${mine} out of 5` : `Rated ${r.rating} out of 5. Tap to rate`} onChange={(v) => set({ratings: {...s.ratings, [r.id]: v}, toast: `You rated ${r.name} ${v} out of 5`})} />
      <NumberStepper label="Servings" value={servings} min={1} max={12} onChange={setServings} />
      <Accordion multiple defaultOpen={['ingredients']} items={[
        {key: 'ingredients', title: 'Ingredients', supporting: `For ${servings}`, content: (
          <View style={{gap: 4}}>{r.ingredients.map((i) => (
            <Text key={i.name} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{fmtQty({qty: scaleQty(i.qty, r.servings, servings), unit: i.unit})} {i.name}</Text>
          ))}</View>
        )},
        {key: 'steps', title: 'Method', supporting: `${r.steps.length} steps`, content: (
          <View style={{gap: 6}}>{r.steps.map((t, i) => <Text key={i} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{i + 1}. {t}</Text>)}</View>
        )},
      ]} />
      <SectionTitle>Plan it</SectionTitle>
      <Select label="Meal" value={slot} options={SLOTS.map((k) => ({label: SLOT_LABEL[k], value: k}))} onChange={(v) => setSlot(v as Slot)} />
      <Button variant="filled" size="m" icon={<Icon name="event" />} onPress={add}>{`Add to ${fmtDay(s.day)}`}</Button>
      <Button variant="tonal" size="m" icon={<Icon name="skillet" />} onPress={() => nav.push({screen: 'cook', params: {id: r.id}, title: `Cooking ${r.name}`})}>Start cooking</Button>
      <Toast />
    </ScreenScroll>
  );
}

export function CookMode({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PpState>();
  const r = recipeById(String(route.params?.id));
  const done = s.cooked[r.id] ?? [];
  const toggle = (i: number) => set({cooked: {...s.cooked, [r.id]: done.includes(i) ? done.filter((x) => x !== i) : [...done, i]}});
  const all = done.length === r.steps.length;
  return (
    <ScreenScroll maxWidth={560}>
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{r.name}</Text>
      <LinearProgress value={done.length / r.steps.length} accessibilityLabel={`${done.length} of ${r.steps.length} steps done`} />
      {r.steps.map((t, i) => <Choice key={i} kind="check" label={`Step ${i + 1}. ${t}`} selected={done.includes(i)} onChange={() => toggle(i)} />)}
      <Button variant="filled" size="m" disabled={!all} onPress={() => { set({cooked: {...s.cooked, [r.id]: []}, toast: `Enjoy your ${r.name.toLowerCase()}`}); nav.back(); }}>Finish cooking</Button>
      {!all ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Tick every step to finish.</Text> : null}
    </ScreenScroll>
  );
}
