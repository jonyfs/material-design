import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Button} from '../../../components/buttons/Button';
import {TextField} from '../../../components/forms/TextField';
import {Snackbar} from '../../../components/collections/Snackbar';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {contacts} from '../data';

interface S { payee: string; amount: string; speed: string; sent: boolean }

export function Pay() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const value = Number(s.amount);
  const invalid = s.amount !== '' && !(value > 0);
  const ready = !!s.payee && value > 0;
  return (
    <ScreenScroll maxWidth={560}>
      <SectionTitle>Send to</SectionTitle>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        {contacts.map((c) => (
          <Pressable key={c.id} style={{alignItems: 'center', gap: 4, width: 72}} accessibilityRole="button"
            accessibilityState={{selected: s.payee === c.id}} accessibilityLabel={`Send to ${c.name}`}
            onPress={() => set({payee: c.id, sent: false})}>
            <Avatar name={c.name} size="l" />
            <Text numberOfLines={1} style={[typescale.labelMedium, {color: s.payee === c.id ? colors.primary : colors.onSurface}]}>{c.first}</Text>
          </Pressable>
        ))}
      </View>
      <TextField variant="outlined" label="Amount" value={s.amount} keyboardType="decimal-pad" leading={<Text style={{color: colors.onSurfaceVariant}}>$</Text>}
        error={invalid} errorText="Enter an amount above zero" onChangeText={(t) => set({amount: t, sent: false})} />
      <SectionTitle>Speed</SectionTitle>
      <SegmentedButton segments={[{key: 'standard', label: 'Standard'}, {key: 'instant', label: 'Instant'}]} selected={[s.speed]} onChange={(k) => k[0] && set({speed: k[0]})} />
      <Chip variant="suggestion" label="Add a note" icon="edit" />
      <Button variant="filled" disabled={!ready} onPress={() => set({sent: true, amount: ''})}>Send money</Button>
      <Snackbar inline open={s.sent} action={{label: 'Undo', onPress: () => set({sent: false})}} onDismiss={() => set({sent: false})}>
        Payment sent
      </Snackbar>
    </ScreenScroll>
  );
}
