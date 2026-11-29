import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Tabs} from '../../../components/navigation/Tabs';
import {BusinessHoursEditor} from '../../../components/forms/BusinessHoursEditor';
import {Switch} from '../../../components/forms/Switch';
import {ScreenScroll, SectionTitle, useAppState, fixtures as f} from '../../_shared';
import {logic, today} from '../data';
import type {DeskState} from '../state';
import {Muted} from '../ui';

export function Admin() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<DeskState>();
  const win = logic.openOn(s.hours, today);
  return (
    <View style={{flex: 1}}>
      <Tabs variant="primary" activeKey={s.aTab} onChange={(k) => set({aTab: k})} tabs={[{key: 'hours', label: 'Opening hours'}, {key: 'spaces', label: 'Spaces'}]} />
      <ScreenScroll maxWidth={760}>
        {s.aTab === 'hours' ? (
          <>
            <Banner tone="info" title="Applies to booking">Days you close cannot be booked, and bookings must fit inside these hours.</Banner>
            <BusinessHoursEditor value={s.hours} onChange={(h) => set({hours: h})} />
            <Button variant="outlined" size="m" onPress={() => set({hours: logic.defaultHours()})}>Restore default hours</Button>
            <Muted>{win ? `Today the space is open until ${logic.clock(win.close)}.` : 'The space is closed today.'}</Muted>
          </>
        ) : (
          <>
            <SectionTitle>Bookable spaces</SectionTitle>
            {s.spaces.map((x) => (
              <Card key={x.id} variant="outlined" style={{padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12}}>
                <View style={{flex: 1, minWidth: 0}}>
                  <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{x.name}</Text>
                  <Muted>{`${x.type} · ${f.money(x.rate)} per hour`}</Muted>
                </View>
                <Switch accessibilityLabel={`${x.name} is bookable`} value={x.bookable} onValueChange={(v) => set({spaces: s.spaces.map((y) => (y.id === x.id ? {...y, bookable: v} : y))})} />
              </Card>
            ))}
          </>
        )}
      </ScreenScroll>
    </View>
  );
}
