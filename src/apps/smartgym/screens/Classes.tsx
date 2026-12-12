import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {DAYS_SHORT} from '../days';
import {bookClass, cancelClass} from '../rules';
import type {GymState} from '../state';

export function Classes() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<GymState>();
  const update = (id: string, fn: (c: GymState['classes'][number]) => GymState['classes'][number]) =>
    set({classes: s.classes.map((c) => (c.id === id ? fn(c) : c))});
  return (
    <ScreenScroll maxWidth={760}>
      <SectionTitle>This week</SectionTitle>
      {s.classes.map((c) => {
        const mine = c.booked.includes('me');
        const waiting = c.waitlist.includes('me');
        const full = c.booked.length >= c.capacity;
        return (
          <Card key={c.id} variant="outlined" style={{padding: 16, gap: 8}}>
            <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{c.name}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
              {`${DAYS_SHORT[c.day]} ${c.time} · ${c.trainer} · ${c.booked.length} of ${c.capacity} booked${c.waitlist.length ? `, ${c.waitlist.length} waiting` : ''}`}
            </Text>
            {mine ? (
              <Button variant="tonal" size="m" icon={<Icon name="event_busy" />} onPress={() => update(c.id, (x) => cancelClass(x, 'me'))}>Cancel booking</Button>
            ) : waiting ? (
              <Button variant="outlined" size="m" icon={<Icon name="hourglass_top" />} onPress={() => update(c.id, (x) => cancelClass(x, 'me'))}>Leave waitlist</Button>
            ) : (
              <Button variant={full ? 'outlined' : 'filled'} size="m" icon={<Icon name={full ? 'hourglass_top' : 'event_available'} />}
                onPress={() => update(c.id, (x) => bookClass(x, 'me'))}>
                {full ? 'Join waitlist' : 'Book a seat'}
              </Button>
            )}
          </Card>
        );
      })}
      <View style={{height: 8}} />
    </ScreenScroll>
  );
}
