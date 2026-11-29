import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {CircularProgress} from '../../../components/collections/CircularProgress';
import {Slider} from '../../../components/forms/Slider';
import {RangeSlider} from '../../../components/forms/RangeSlider';
import {ScreenScroll, SectionTitle, Grid, useAppState} from '../../_shared';
import {logic} from '../data';
import {initialState, todayStats, type FitState} from '../state';
import {Muted} from '../ui';

export function Goals() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<FitState>();
  const t = todayStats(s.workouts);
  const weekMin = s.workouts.filter((w) => w.day > -7).reduce((a, w) => a + w.minutes, 0);
  const rings = [
    {k: 'Steps today', pct: logic.goalPct(t.steps, s.stepGoal), note: `${t.steps.toLocaleString('en-US')} of ${s.stepGoal.toLocaleString('en-US')}`},
    {k: 'Active minutes this week', pct: logic.goalPct(weekMin, s.weekGoal), note: `${weekMin} of ${s.weekGoal} min`},
  ];
  return (
    <ScreenScroll maxWidth={760}>
      <Grid minItem={220}>
        {rings.map((r) => (
          <Card key={r.k} variant="outlined" style={{padding: 16, alignItems: 'center', gap: 8}}>
            <CircularProgress value={r.pct / 100} size={96} strokeWidth={10} accessibilityLabel={`${r.k}: ${r.pct} percent`} />
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{r.k}</Text>
            <Muted>{r.note}</Muted>
          </Card>
        ))}
      </Grid>
      <SectionTitle>Daily steps goal</SectionTitle>
      <Slider accessibilityLabel="Daily steps goal" min={3000} max={20000} step={500} value={s.stepGoal} onValueChange={(v) => set({stepGoal: v})} />
      <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{`${s.stepGoal.toLocaleString('en-US')} steps`}</Text>
      <SectionTitle>Weekly active minutes</SectionTitle>
      <Slider accessibilityLabel="Weekly active minutes goal" min={60} max={300} step={30} value={s.weekGoal} onValueChange={(v) => set({weekGoal: v})} />
      <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{`${s.weekGoal} minutes`}</Text>
      <SectionTitle>Target heart rate zone</SectionTitle>
      <RangeSlider value={s.hr} min={90} max={200} step={5} minGap={10} format={(n) => `${n} bpm`} labels={['Zone low', 'Zone high']}
        onChange={(v) => set({hr: logic.clampRange(v, 90, 200, 10)})} />
      <Muted>Pulse Track highlights workouts that stay inside this zone.</Muted>
      <Button variant="outlined" size="m" onPress={() => set({stepGoal: initialState.stepGoal, weekGoal: initialState.weekGoal, hr: initialState.hr})}>Reset goals</Button>
    </ScreenScroll>
  );
}
