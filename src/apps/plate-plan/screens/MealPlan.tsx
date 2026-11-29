import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {WeekStrip} from '../../../components/forms/WeekStrip';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Calendar} from '../../../components/expressive/Calendar';
import {Dialog} from '../../../components/collections/Dialog';
import {WaffleChart} from '../../../components/charts/WaffleChart';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {recipes, recipeById, weekDays, setMeal, clearMeal, slotCounts, SLOTS, SLOT_LABEL, TODAY, fmtDay, type Slot} from '../data';
import {Toast, type PpState} from '../ui';

const TIMES: Record<Slot, [string, string]> = {breakfast: ['08:00', '08:30'], lunch: ['12:30', '13:15'], dinner: ['19:00', '20:00']};
const NOW = new Date(`${TODAY}T09:00:00`).getTime();

export function MealPlan() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PpState>();
  const days = weekDays(TODAY);
  const counts = slotCounts(s.plan, days);
  const planned = counts.breakfast + counts.lunch + counts.dinner;
  const events = Object.entries(s.plan).flatMap(([day, slots]) => SLOTS.filter((k) => slots[k]).map((k) => ({
    id: `${day}-${k}`, title: recipeById(slots[k]!.recipeId).name, start: `${day}T${TIMES[k][0]}:00`, end: `${day}T${TIMES[k][1]}:00`, recipeId: slots[k]!.recipeId,
  })));
  const closeDialog = () => set({addSlot: null, pickText: '', pickId: '', pickError: ''});
  const confirmAdd = () => {
    if (!s.pickId) return set({pickError: 'Choose a recipe from the list'});
    set({plan: setMeal(s.plan, s.day, s.addSlot!, {recipeId: s.pickId, servings: s.pickServings}), addSlot: null, pickText: '', pickId: '', pickError: '', toast: `Added to ${SLOT_LABEL[s.addSlot!].toLowerCase()}`});
  };
  const day = s.plan[s.day] ?? {};
  return (
    <View style={{flex: 1}}>
    <ScreenScroll maxWidth={760}>
      <WeekStrip days={days.map((d) => {
        const n = SLOTS.filter((k) => s.plan[d]?.[k]).length;
        return {date: d, availability: n === 0 ? 'open' : n === 3 ? 'full' : 'few'};
      })} selected={s.day} onSelect={(d) => set({day: d, calDate: d})} locale="en" />
      <SegmentedButton accessibilityLabel="Plan view" segments={[{key: 'day', label: 'Day'}, {key: 'month', label: 'Month'}]} selected={[s.view]} onChange={(k) => k[0] && set({view: k[0]})} />
      {s.view === 'day' ? (
        <>
          <SectionTitle>{fmtDay(s.day)}</SectionTitle>
          {SLOTS.map((k) => {
            const m = day[k];
            const r = m ? recipeById(m.recipeId) : null;
            return (
              <Card key={k} variant="outlined" style={{padding: 12, gap: 8}}>
                <Text style={[typescale.labelLarge, {color: colors.primary}]}>{SLOT_LABEL[k]}</Text>
                {r && m ? (
                  <>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                      <Text style={[typescale.titleMedium, {color: colors.onSurface, flex: 1}]}>{r.name}</Text>
                      <IconButton icon={<Icon name="open_in_new" />} accessibilityLabel={`Open ${r.name}`} onPress={() => nav.push({screen: 'recipe', params: {id: r.id}, title: r.name})} />
                      <IconButton icon={<Icon name="delete" />} accessibilityLabel={`Remove ${r.name} from ${SLOT_LABEL[k].toLowerCase()}`} onPress={() => set({plan: clearMeal(s.plan, s.day, k), toast: `${r.name} removed`})} />
                    </View>
                    <NumberStepper label="Servings" value={m.servings} min={1} max={12} onChange={(v) => set({plan: setMeal(s.plan, s.day, k, {...m, servings: v})})} />
                  </>
                ) : <Button variant="tonal" size="m" icon={<Icon name="add" />} onPress={() => set({addSlot: k, pickServings: s.defaultServings})}>{`Add ${SLOT_LABEL[k].toLowerCase()}`}</Button>}
              </Card>
            );
          })}
        </>
      ) : (
        <Calendar view={s.calView} onViewChange={(v) => set({calView: v})} date={s.calDate} onDateChange={(d) => set({calDate: d, day: days.includes(d) ? d : s.day})} now={NOW} events={events} readOnly height={440} locale="en" holidays={false}
          onEventClick={(o) => nav.push({screen: 'recipe', params: {id: String(o.recipeId)}, title: String(o.title)})} />
      )}
      <SectionTitle>This week</SectionTitle>
      <WaffleChart title={`${planned} of 21 meals planned`} accessibilityLabel={`${planned} of 21 meals planned`} columns={7} rows={3} cell={14} gap={3}
        slices={[{label: 'Breakfast', value: counts.breakfast}, {label: 'Lunch', value: counts.lunch}, {label: 'Dinner', value: counts.dinner}, {label: 'Open', value: 21 - planned}]} />
      <Toast />
    </ScreenScroll>
      <Dialog open={!!s.addSlot} headline={s.addSlot ? `Add ${SLOT_LABEL[s.addSlot].toLowerCase()}` : ''} onDismiss={closeDialog}
        actions={<><Button variant="text" size="m" onPress={closeDialog}>Cancel</Button><Button variant="text" size="m" onPress={confirmAdd}>Add meal</Button></>}>
        <View style={{gap: 12}}>
          <Autocomplete label="Recipe" variant="outlined" value={s.pickText} options={recipes.map((r) => ({label: r.name, value: r.id, supporting: `${r.minutes} min`}))}
            error={!!s.pickError} errorText={s.pickError} onChangeText={(t) => set({pickText: t, pickId: '', pickError: ''})} onSelect={(o) => set({pickText: o.label, pickId: o.value, pickError: ''})} />
          <NumberStepper label="Servings" value={s.pickServings} min={1} max={12} onChange={(v) => set({pickServings: v})} />
        </View>
      </Dialog>
    </View>
  );
}
