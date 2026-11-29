import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Avatar} from '../../../components/core/Avatar';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f} from '../../_shared';
import {balance, transactions, type Transaction, type Payment} from '../data';

export function TransactionRow({t, onPress}: {t: Transaction; onPress?: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <ListItem
      headline={t.merchant}
      supporting={`${t.category} · ${f.relativeDay(f.daysFromAnchor(t.day))}`}
      leading={<Avatar name={t.merchant} size="m" />}
      trailing={<Text style={[typescale.labelLarge, {color: t.amount > 0 ? colors.primary : colors.onSurface}]}>{f.money(t.amount)}</Text>}
      onPress={onPress}
    />
  );
}

/** Payments sent from Pay, as rows that sit above the fixture history. */
export function sentRows(outbox: Payment[]): Transaction[] {
  return outbox.map((p) => ({id: p.id, merchant: p.to, category: 'Transfer', amount: -p.amount, day: 0}));
}

export function Home() {
  const {colors, typescale, shape} = useTheme();
  const nav = useAppNav();
  const [outbox] = useAppState<{outbox: Payment[]}, Payment[]>((s) => s.outbox);
  const sent = sentRows(outbox);
  const total = balance + sent.reduce((a, t) => a + t.amount, 0);
  return (
    <ScreenScroll>
      <Card variant="filled" style={{padding: 20, gap: 4, backgroundColor: colors.primaryContainer, borderRadius: shape.extraLarge}}>
        <Text style={[typescale.labelLarge, {color: colors.onPrimaryContainer}]}>Total balance</Text>
        <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onPrimaryContainer}]}>{f.money(total)}</Text>
        <View style={{flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap'}}>
          <Button variant="filled" size="m" icon={<Icon name="send" />} onPress={() => nav.select('pay')}>Send</Button>
          <Button variant="tonal" size="m" icon={<Icon name="credit_card" />} onPress={() => nav.select('cards')}>Cards</Button>
        </View>
      </Card>
      <Banner tone="info" title="Round-ups are on" actions={[{label: 'Review', onPress: () => nav.select('insights')}]}>
        You saved $12.40 this week by rounding up purchases.
      </Banner>
      <SectionTitle>Recent activity</SectionTitle>
      <Card variant="outlined">
        <List>
          {[...sent, ...transactions.slice(0, 8)].map((t) => (
            <TransactionRow key={t.id} t={t} onPress={() => nav.push({screen: 'transaction', params: {id: t.id}, title: t.merchant})} />
          ))}
        </List>
      </Card>
    </ScreenScroll>
  );
}
