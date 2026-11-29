import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Stepper} from '../../../components/navigation/Stepper';
import {Radio} from '../../../components/forms/Radio';
import {Rating} from '../../../components/forms/Rating';
import {Carousel} from '../../../components/expressive/Carousel';
import {MaterialShape} from '../../../components/expressive/MaterialShape';
import {VariableHeading} from '../../../components/futurist/VariableHeading';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {achievements, logic, questionsFor, units} from '../data';
import type {LingoState} from '../state';
import {Muted} from '../ui';

function useStart() {
  const nav = useAppNav();
  const [, set] = useAppState<LingoState, number>((s) => s.xp);
  return (unit: string) => {
    set({run: {unit, step: 0, picked: null, checked: false, correct: 0, done: false, rating: 0, xpGained: 0}});
    nav.push({screen: 'lesson', title: `Lesson: ${units.find((u) => u.id === unit)?.title}`});
  };
}

export function Learn() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<LingoState>();
  const start = useStart();
  return (
    <ScreenScroll maxWidth={820}>
      <Card variant="filled" style={{padding: 20, gap: 8, backgroundColor: colors.tertiaryContainer}}>
        <VariableHeading trigger="press" axes={{wght: 800}} style={[typescale.headlineMedium, {color: colors.onTertiaryContainer}]}>Hello, Zelani</VariableHeading>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Chip variant="assist" icon="bolt" label={`${s.xp} XP`} />
          <Chip variant="assist" icon="local_fire_department" label={`${s.streak} day streak`} />
        </View>
        <Text style={[typescale.bodyMedium, {color: colors.onTertiaryContainer}]}>Zelani is an invented language, made for this demo.</Text>
      </Card>
      <SectionTitle>Pick a unit</SectionTitle>
      <Carousel variant="multi-browse" label="Units" onSelect={(_, i) => start(units[i].id)}
        items={units.map((u) => ({key: u.id, label: u.title, supporting: `${s.done[u.id] ?? 0} of 4 correct`, media: (
          <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.secondaryContainer}}><MaterialShape name={u.shape} size={72} color={colors.secondary} /></View>
        )}))} />
      <SectionTitle>Your path</SectionTitle>
      {units.map((u) => {
        const best = s.done[u.id] ?? 0;
        return (
          <Card key={u.id} variant="outlined" style={{padding: 16, gap: 8}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
              <View aria-hidden><MaterialShape name={u.shape} size={40} color={best === 4 ? colors.primary : colors.outline} /></View>
              <View style={{flex: 1}}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{u.title}</Text>
                <Muted>{best === 4 ? 'Mastered' : best ? 'In progress' : 'Not started'}</Muted>
              </View>
              <Button variant={best === 4 ? 'outlined' : 'filled'} size="m" onPress={() => start(u.id)}>{best === 4 ? 'Practise again' : best ? 'Continue' : 'Start'}</Button>
            </View>
            <LinearProgress value={best / 4} accessibilityLabel={`${u.title} progress`} />
          </Card>
        );
      })}
      <Snackbar inline open={!!s.snack} action={{label: 'Dismiss', onPress: () => set({snack: null})}} onDismiss={() => set({snack: null})}>{s.snack ?? ''}</Snackbar>
    </ScreenScroll>
  );
}

export function Lesson() {
  const {colors, typescale, shape} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<LingoState>();
  const run = s.run;
  if (!run) return <ScreenScroll><Muted>Pick a unit in Learn to start a lesson.</Muted></ScreenScroll>;
  const qs = questionsFor(run.unit);
  const q = qs[Math.min(run.step, qs.length - 1)];
  const right = run.picked === q.answer;
  const patch = (p: Partial<typeof run>) => set({run: {...run, ...p}});
  const check = () => run.picked && patch({checked: true, correct: run.correct + (right ? 1 : 0)});
  const next = () => {
    if (run.step < qs.length - 1) return patch({step: run.step + 1, picked: null, checked: false});
    const gain = logic.xpFor(run.correct, qs.length, s.streak);
    const earned = new Set([...s.earned, 'a1', ...(run.correct === qs.length ? ['a2'] : [])]);
    set({run: {...run, done: true, xpGained: gain}, xp: s.xp + gain, done: {...s.done, [run.unit]: Math.max(s.done[run.unit] ?? 0, run.correct)}, earned: [...earned], snack: `Lesson complete: +${gain} XP`});
  };
  return (
    <ScreenScroll maxWidth={640}>
      <Stepper steps={qs.map((_, i) => ({label: `Q${i + 1}`}))} active={run.done ? qs.length : run.step} />
      {run.done ? (
        <Card variant="filled" style={{padding: 20, gap: 12, alignItems: 'center'}}>
          <MaterialShape name="sunny" size={64} color={colors.primary} />
          <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`${run.correct} of ${qs.length} correct`}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`You earned ${run.xpGained} XP.`}</Text>
          <Rating label="Rate this lesson" value={run.rating} onChange={(n) => patch({rating: n})} />
          <Button variant="filled" size="m" onPress={() => nav.back()}>Back to lessons</Button>
        </Card>
      ) : (
        <>
          <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`What does "${q.zel}" mean?`}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Answers" style={{gap: 8}}>
            {q.options.map((o) => {
              const on = run.picked === o;
              const mark = run.checked ? (o === q.answer ? colors.primary : on ? colors.error : colors.outlineVariant) : on ? colors.primary : colors.outlineVariant;
              return (
                <Pressable key={o} accessibilityRole="radio" accessibilityState={{checked: on, disabled: run.checked}} disabled={run.checked} onPress={() => patch({picked: o})}
                  style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, borderWidth: 2, borderColor: mark, borderRadius: shape.large}}>
                  <View pointerEvents="none" aria-hidden><Radio selected={on} /></View>
                  <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{o}</Text>
                </Pressable>
              );
            })}
          </View>
          {run.checked ? (
            <View accessibilityLiveRegion="polite" style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
              <Icon name={right ? 'check_circle' : 'cancel'} color={right ? colors.primary : colors.error} />
              <Text style={[typescale.titleSmall, {color: right ? colors.primary : colors.error}]}>{right ? 'Correct' : `Not quite. The answer is ${q.answer}.`}</Text>
            </View>
          ) : null}
          {run.checked ? <Button variant="filled" size="m" onPress={next}>{run.step < qs.length - 1 ? 'Continue' : 'Finish'}</Button> : <Button variant="filled" size="m" disabled={!run.picked} onPress={check}>Check</Button>}
        </>
      )}
    </ScreenScroll>
  );
}
