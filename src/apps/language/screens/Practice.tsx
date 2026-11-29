import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Countdown} from '../../../components/collections/Countdown';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {ExpressiveTextField} from '../../../components/expressive/ExpressiveTextField';
import {OTPInput} from '../../../components/forms/OTPInput';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {logic, words} from '../data';
import type {LingoState} from '../state';
import {Muted} from '../ui';

const FOUR = words.filter((w) => w.zel.length === 4);

export function Practice() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<LingoState>();
  const [round, setRound] = React.useState(0);
  const w = FOUR[round % FOUR.length];
  const live = s.timerEnd !== null;
  const advance = (ok: boolean) => {
    set({score: s.score + (ok && live ? 1 : 0), practiceMsg: ok ? 'Correct' : `Not quite. Try again or skip.`, answer: ok ? '' : s.answer, otp: ok ? '' : s.otp, xp: s.xp + (ok ? 5 : 0)});
    if (ok) setRound(round + 1);
  };
  const submitText = () => advance(logic.checkAnswer(s.answer, [w.en]));
  const submitOtp = (code: string) => advance(logic.checkAnswer(code, [w.zel]));
  const start = () => set({timerEnd: Date.now() + 60000, score: 0, practiceMsg: null}); // wall clock on purpose: Countdown counts real seconds
  return (
    <ScreenScroll maxWidth={640}>
      <SegmentedButton accessibilityLabel="Exercise type" segments={[{key: 'translate', label: 'Translate'}, {key: 'listen', label: 'Spell'}]} selected={[s.mode]}
        onChange={(k) => k[0] && set({mode: k[0] as 'translate' | 'listen', practiceMsg: null, answer: '', otp: ''})} />
      <Card variant="outlined" style={{padding: 16, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap'}}>
          {live ? (
            <Countdown endsAt={s.timerEnd!} duration={60} warnBelow={10} onExpired={() => set({timerEnd: null, practiceMsg: `Time is up. You scored ${s.score}.`})} />
          ) : <Muted>Timed round: 60 seconds, one point per word.</Muted>}
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{`Score ${s.score}`}</Text>
        </View>
        <Button variant={live ? 'outlined' : 'tonal'} size="m" icon={<Icon name={live ? 'stop' : 'timer'} />} onPress={() => (live ? set({timerEnd: null, practiceMsg: `Stopped. You scored ${s.score}.`}) : start())}>{live ? 'Stop round' : 'Start timed round'}</Button>
      </Card>
      {s.mode === 'translate' ? (
        <>
          <SectionTitle>{`Translate "${w.zel}" into English`}</SectionTitle>
          <ExpressiveTextField label="English meaning" labelPosition="above" value={s.answer} onChangeText={(t) => set({answer: t, practiceMsg: null})} />
          <Button variant="filled" size="m" disabled={!s.answer.trim()} onPress={submitText}>Check answer</Button>
        </>
      ) : (
        <>
          <SectionTitle>{`Spell the Zelani word for "${w.en}"`}</SectionTitle>
          <OTPInput length={4} alphanumeric label="Four letters" value={s.otp} onChangeText={(c) => set({otp: c, practiceMsg: null})} onComplete={submitOtp} />
        </>
      )}
      <Button variant="text" size="m" onPress={() => { setRound(round + 1); set({answer: '', otp: '', practiceMsg: null}); }}>Skip word</Button>
      <View accessibilityLiveRegion="polite"><Text style={[typescale.titleSmall, {color: s.practiceMsg === 'Correct' ? colors.primary : colors.onSurfaceVariant}]}>{s.practiceMsg ?? ' '}</Text></View>
    </ScreenScroll>
  );
}
