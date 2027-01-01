import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Button} from '../../../components/buttons/Button';
import {TextField} from '../../../components/forms/TextField';
import {Snackbar} from '../../../components/collections/Snackbar';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, SectionTitle, useAppState, fixtures as f} from '../../_shared';
import {contacts, SPEED_FEE, type Payment} from '../data';

interface S { payee: string; amount: string; speed: string; note: string | null; sent: boolean; outbox: Payment[] }

const ETA: Record<string, string> = {standard: 'Arrives in 1 business day, no fee', instant: 'Arrives in seconds, $0.50 fee'};

export function Pay() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const value = Number(s.amount);
  const invalid = s.amount !== '' && !(value > 0);
  const ready = !!s.payee && value > 0;
  const to = contacts.find((c) => c.id === s.payee);
  const send = () => {
    if (!to) return;
    const p: Payment = {id: `sent-${s.outbox.length + 1}`, to: to.name, amount: value + SPEED_FEE[s.speed], speed: s.speed, note: s.note};
    set({sent: true, amount: '', outbox: [...s.outbox, p]});
  };
  // Undo takes the last payment out of the activity and puts its amount back in the form.
  const undo = () => {
    const last = s.outbox[s.outbox.length - 1];
    if (!last) return set({sent: false});
    set({sent: false, outbox: s.outbox.slice(0, -1), amount: String(last.amount - SPEED_FEE[last.speed])});
  };
  return (
    <View style={{flex: 1, minHeight: 0}}>
    <ScreenScroll maxWidth={560}>
      <SectionTitle>Send to</SectionTitle>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        {contacts.map((c) => (
          <Pressable key={c.id} style={{alignItems: 'center', gap: 4, width: 72}} accessibilityRole="button"
            accessibilityState={{selected: s.payee === c.id}} accessibilityHint={`Send money to ${c.name}`}
            onPress={() => set({payee: c.id, sent: false})}>
            {/* decorative: the button is named by its visible first name, computed from content */}
            <View aria-hidden>
              <Avatar name={c.name} size="l" />
            </View>
            <Text numberOfLines={1} style={[typescale.labelMedium, {color: s.payee === c.id ? colors.primary : colors.onSurface}]}>{c.first}</Text>
          </Pressable>
        ))}
      </View>
      <TextField variant="outlined" label="Amount" value={s.amount} keyboardType="decimal-pad" leading={<Text style={{color: colors.onSurfaceVariant}}>$</Text>}
        error={invalid} errorText="Enter an amount above zero" onChangeText={(t) => set({amount: t, sent: false})} />
      <SectionTitle>Speed</SectionTitle>
      <SegmentedButton segments={[{key: 'standard', label: 'Standard'}, {key: 'instant', label: 'Instant'}]} selected={[s.speed]} onChange={(k) => k[0] && set({speed: k[0]})} />
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{ETA[s.speed]}</Text>
      <Chip variant="suggestion" label={s.note === null ? 'Add a note' : 'Remove note'} icon={s.note === null ? 'edit' : 'close'} onPress={() => set({note: s.note === null ? '' : null})} />
      {s.note !== null ? <TextField variant="outlined" label="Note" value={s.note} onChangeText={(t) => set({note: t})} /> : null}
      <Button variant="filled" size="m" disabled={!ready} onPress={send}>Send money</Button>
    </ScreenScroll>
      {/* Outside the scroll: on a short phone the end of the form is below the fold, and so would the message be. */}
      <View style={{width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: s.sent ? 8 : 0}}>
      <Snackbar inline open={s.sent} action={{label: 'Undo', onPress: undo}} onDismiss={() => set({sent: false})}>
        {`Sent ${to ? f.money(s.outbox[s.outbox.length - 1]?.amount ?? 0) + ' to ' + to.first : 'payment'}`}
      </Snackbar>
      </View>
    </View>
  );
}
