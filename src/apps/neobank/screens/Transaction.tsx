import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Divider} from '../../../components/core/Divider';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, fixtures as f, type Route} from '../../_shared';
import {transactions} from '../data';

export function TransactionDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const t = transactions.find((x) => x.id === route.params?.id) ?? transactions[0];
  const row = (k: string, v: string) => (
    <View style={{flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12}}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{k}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{v}</Text>
    </View>
  );
  return (
    <ScreenScroll maxWidth={560}>
      <View style={{alignItems: 'center', gap: 8, paddingVertical: 16}}>
        <Avatar name={t.merchant} size="xl" />
        <Text style={[typescale.headlineSmall, {color: colors.onSurface}]}>{t.merchant}</Text>
        <Text style={[typescale.displaySmall, {color: t.amount > 0 ? colors.primary : colors.onSurface}]}>{f.money(t.amount)}</Text>
        <Chip variant="assist" label={t.category} />
      </View>
      <Divider />
      {row('Date', f.formatDay(f.daysFromAnchor(t.day)))}
      {row('Status', 'Completed')}
      {row('Reference', `LB-${t.id.toUpperCase()}-2026`)}
    </ScreenScroll>
  );
}
