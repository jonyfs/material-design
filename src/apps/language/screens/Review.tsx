import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Badge} from '../../../components/core/Badge';
import {Button} from '../../../components/buttons/Button';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Snackbar} from '../../../components/collections/Snackbar';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {logic, words} from '../data';
import type {LingoState} from '../state';
import {Muted} from '../ui';

export function Review() {
  const {colors, typescale, shape} = useTheme();
  const [s, set] = useAppState<LingoState>();
  const due = Object.entries(s.cards).filter(([, c]) => logic.isDue(c)).map(([id]) => id);
  const total = Object.keys(s.cards).length;
  const current = words.find((w) => w.id === due[0]);
  const grade = (ok: boolean) => {
    if (!current) return;
    const c = s.cards[current.id];
    const box = logic.nextBox(c.box, ok);
    set({cards: {...s.cards, [current.id]: {box, due: logic.intervalDays(box)}}, flipped: false, reviewed: s.reviewed + 1, xp: s.xp + (ok ? 3 : 0),
      snack: ok ? `Next review in ${logic.intervalDays(box)} days` : 'Back to the first box. See it again soon.'});
  };
  const reset = () => set({cards: Object.fromEntries(Object.entries(s.cards).map(([id, c]) => [id, {...c, due: 0}])), snack: 'Cards are due again'});
  return (
    <ScreenScroll maxWidth={560}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Due today</Text>
        <Badge count={due.length} label="cards due" />
      </View>
      <LinearProgress value={(total - due.length) / total} accessibilityLabel="Cards reviewed today" />
      {current ? (
        <Card variant="elevated" onPress={() => set({flipped: !s.flipped})}          style={{padding: 32, minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: shape.extraLarge}}>
          <Text style={[typescale.displaySmall, {color: colors.onSurface}]}>{s.flipped ? current.en : current.zel}</Text>
          <Muted>{s.flipped ? 'Meaning' : 'Tap to reveal'}</Muted>
        </Card>
      ) : (
        <Card variant="filled" style={{padding: 24, alignItems: 'center', gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>All caught up</Text>
          <Muted>Come back tomorrow, or make the cards due again.</Muted>
          <Button variant="tonal" size="m" onPress={reset}>Review again</Button>
        </Card>
      )}
      {current ? (
        <View style={{flexDirection: 'row', gap: 8}}>
          <Button variant="outlined" size="m" disabled={!s.flipped} onPress={() => grade(false)}>Again</Button>
          <Button variant="filled" size="m" disabled={!s.flipped} onPress={() => grade(true)}>Got it</Button>
        </View>
      ) : null}
      <SectionTitle>{`Reviewed this session: ${s.reviewed}`}</SectionTitle>
      <Snackbar inline open={!!s.snack} action={{label: 'Dismiss', onPress: () => set({snack: null})}} onDismiss={() => set({snack: null})}>{s.snack ?? ''}</Snackbar>
    </ScreenScroll>
  );
}
