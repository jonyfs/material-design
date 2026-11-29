import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {Snackbar} from '../../../components/collections/Snackbar';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {MaskedField} from '../../../components/forms/MaskedField';
import {ScreenScroll, SectionTitle, useAppState, fixtures as f} from '../../_shared';
import type {GateState} from '../state';
import {Muted} from '../ui';
import {useToast} from '../toast';

export function Wallet() {
  const {colors, typescale, shape} = useTheme();
  const [s, set] = useAppState<GateState>();
  const {toast, clear} = useToast('wallet');
  const addCard = () => {
    if (!s.newCardValid) return set({cardMsg: 'Enter a valid card number'});
    const last4 = s.newCard.replace(/\D/g, '').slice(-4);
    set({cards: [...s.cards, {id: `c${s.cards.length + 1}`, last4}], newCard: '', newCardValid: false, cardMsg: null, toast: {screen: 'wallet', msg: `Card ending ${last4} added`}});
  };
  return (
    <ScreenScroll maxWidth={560}>
      <Card variant="filled" style={{padding: 20, gap: 4, backgroundColor: colors.primaryContainer, borderRadius: shape.extraLarge}}>
        <Text style={[typescale.labelLarge, {color: colors.onPrimaryContainer}]}>Wallet balance</Text>
        <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onPrimaryContainer}]}>{f.money(s.balance)}</Text>
      </Card>
      <SectionTitle>Add funds</SectionTitle>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'}}>
        <NumberStepper label="Amount" value={s.topup} min={10} max={200} step={10} suffix="$" onChange={(v) => set({topup: v})} />
        <Button variant="filled" size="m" icon={<Icon name="add_card" />} onPress={() => set({balance: s.balance + s.topup, toast: {screen: 'wallet', msg: `Added ${f.money(s.topup)} to your wallet`}})}>{`Add ${f.money(s.topup)}`}</Button>
      </View>
      <SectionTitle>Saved cards</SectionTitle>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        {s.cards.map((c) => <Chip key={c.id} variant="input" icon="credit_card" label={`Card ending ${c.last4}`} selected={s.defaultCard === c.id} onPress={() => set({defaultCard: c.id, toast: {screen: 'wallet', msg: `Card ending ${c.last4} is now your default`}})} onClose={() => set({cards: s.cards.filter((x) => x.id !== c.id), toast: {screen: 'wallet', msg: `Card ending ${c.last4} removed`}})} />)}
      </View>
      {s.cards.length === 0 ? <Muted>No saved cards.</Muted> : <Muted>Select a card to make it your default.</Muted>}
      <MaskedField format="card" label="Add a card" showExample supporting="Demo card: 4242 4242 4242 4242" value={s.newCard} onChangeText={(raw) => set({newCard: raw, cardMsg: null})} onValidChange={(v) => set({newCardValid: v})} />
      {s.cardMsg ? <Text style={[typescale.bodySmall, {color: colors.error}]}>{s.cardMsg}</Text> : null}
      <Button variant="outlined" size="m" onPress={addCard}>Save card</Button>
      <Snackbar inline open={!!toast} action={{label: 'Dismiss', onPress: clear}} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
    </ScreenScroll>
  );
}
