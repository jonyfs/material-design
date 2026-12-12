import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {CircularProgress} from '../../../components/collections/CircularProgress';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState} from '../../_shared';
import {templates, exercises, initialClasses} from '../data';
import {recoveryScore} from '../rules';
import type {GymState} from '../state';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Today() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<GymState>();
  const today = 0; // sample week: day 0 is Monday 2026-06-15
  const score = recoveryScore({lastSessionDay: -1, today, sessionDays: [-1, -2]});
  const next = s.classes.find((c) => c.booked.includes('me') || c.waitlist.includes('me'));
  const suggested = templates[0];
  return (
    <ScreenScroll maxWidth={760}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Good morning, Alex</Text>

      <Card variant="elevated" style={{padding: 16, gap: 12}}>
        <Placeholder seed="smartgym-pass" height={140} radius={16} label="Membership pass" />
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>SmartGym Central · Member SG-4471-0926</Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
          {s.checkedIn ? 'You are checked in. Enjoy the session.' : 'Show this pass at the turnstile, or check in here.'}
        </Text>
        <Button variant={s.checkedIn ? 'tonal' : 'filled'} size="m" icon={<Icon name={s.checkedIn ? 'check_circle' : 'qr_code_2'} />}
          onPress={() => set({checkedIn: !s.checkedIn})}>
          {s.checkedIn ? 'Checked in' : 'Check in'}
        </Button>
      </Card>

      <SectionTitle>Recovery</SectionTitle>
      <Card variant="outlined" style={{padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16}}>
        <CircularProgress value={score / 100} size={96} strokeWidth={10} accessibilityLabel={`Recovery score ${score} out of 100`} />
        <View style={{flex: 1, gap: 4}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{score >= 70 ? 'Ready to train' : 'Take a lighter day'}</Text>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Based on rest since your last session and the load of the last three days.</Text>
        </View>
      </Card>

      <SectionTitle>Suggested workout</SectionTitle>
      <Card variant="filled" style={{padding: 16, gap: 8}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{suggested.name}</Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
          {`${suggested.minutes} min · ${suggested.exerciseIds.map((id) => exercises.find((e) => e.id === id)?.name ?? id).join(', ')}`}
        </Text>
        <Button variant="tonal" size="m" icon={<Icon name="play_arrow" />} onPress={() => nav.select('train')}>Start in Train</Button>
      </Card>

      <SectionTitle>This week</SectionTitle>
      <Card variant="outlined" style={{padding: 16, gap: 8}}>
        <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`${s.sessionsThisWeek} of ${s.sessionGoal} sessions`}</Text>
        <LinearProgress value={s.sessionsThisWeek / s.sessionGoal} accessibilityLabel="Weekly session goal" />
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{DAYS.join(' · ')}</Text>
      </Card>

      <SectionTitle>Next class</SectionTitle>
      <Card variant="outlined" style={{padding: 16, gap: 8}} onPress={() => nav.select('classes')} accessibilityLabel="Open the class schedule">
        {next ? (
          <>
            <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{next.name}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
              {`${DAYS[next.day]} ${next.time} · ${next.trainer}${next.booked.includes('me') ? '' : ' · on the waitlist'}`}
            </Text>
          </>
        ) : (
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`No class booked. ${initialClasses.length} classes this week.`}</Text>
        )}
      </Card>
    </ScreenScroll>
  );
}
