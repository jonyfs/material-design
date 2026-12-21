import React from 'react';
import {View, Text, ScrollView} from '../../../../rn';
import {countLabel} from '../../../_shared';
import {useTheme} from '../../../../theme/ThemeContext';
import {Button} from '../../../../components/buttons/Button';
import {EmptyState} from '../../../../components/collections/EmptyState';
import {Block, Tap, Tonal, VisitStatus} from '../../features/ui/ui';
import {money, timeOf} from '../../features/ui/fmt';
import session, {type FrontState} from './session';
import model, {type Line} from './frontDeskModel';
import type {VisitRow} from './frontDeskData';

const TIPS: {label: string; bps: number}[] = [{label: 'No tip', bps: 0}, {label: 'Tip 10%', bps: 1000}, {label: 'Tip 15%', bps: 1500}, {label: 'Tip 20%', bps: 2000}];
const METHODS: {key: 'cash' | 'card' | 'split'; label: string}[] = [{key: 'card', label: 'Card'}, {key: 'cash', label: 'Cash'}, {key: 'split', label: 'Split card and cash'}];
const TENDER_WORD: Record<string, string> = {card: 'Card', cash: 'Cash', instant: 'Instant'};

type Props = {visits: VisitRow[]; state: FrontState; tz: string; currency: string; onPay: (id: string, totalCents: number, lines: Line[]) => void};

/** Checkout of a visit that is in the chair or done today. Takings are recorded in this session only and can be undone. */
export function Checkout({visits, state, tz, currency, onPay}: Props) {
  const {colors, typescale} = useTheme();
  const [picked, setPicked] = React.useState<string | null>(null);
  const [tipBps, setTipBps] = React.useState(0);
  const [method, setMethod] = React.useState<'cash' | 'card' | 'split'>('card');
  const candidates = visits.filter((v) => {
    const st = session.statusOf(state, v);
    return st === 'in_service' || st === 'done';
  });
  const chosen = candidates.find((v) => v.id === picked) ?? candidates[0];
  if (!chosen) {
    return (
      <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 960, alignSelf: 'center'}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Checkout</Text>
        <EmptyState headline="Nothing to check out" body="A visit appears here once it is in the chair or done. Check a client in on the Floor first." icon="point_of_sale" />
      </ScrollView>
    );
  }
  const checkout = model.checkoutFor(chosen.items.map((i) => ({priceCentsSnapshot: i.cents})), tipBps);
  const lines = model.splitLines(checkout.totalCents, method);
  const paid = state.payments[chosen.id];
  const lineText = (l: Line) => `${TENDER_WORD[l.method] ?? l.method} ${money(l.cents, currency)}`;

  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 960, alignSelf: 'center'}}>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Checkout</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${countLabel(candidates.length, 'visit')} in the chair or done today`}</Text>
      </View>

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        <View style={{flexGrow: 1, flexBasis: 260, gap: 8}}>
          <Block title="Visits">
            <View accessibilityRole="radiogroup" accessibilityLabel="Visit to check out" style={{gap: 8}}>
              {candidates.map((v) => (
                <Tap key={v.id} role="radio" checked={chosen.id === v.id} onPress={() => setPicked(v.id)} radius={16}
                  style={{minHeight: 56, padding: 12, gap: 4, backgroundColor: chosen.id === v.id ? colors.secondaryContainer : colors.surfaceContainerLow}}>
                  <Text style={[typescale.titleSmall, {color: chosen.id === v.id ? colors.onSecondaryContainer : colors.onSurface}]}>{`${timeOf(v.startMs, tz)}  ${v.client}`}</Text>
                  <VisitStatus status={v.status} />
                </Tap>
              ))}
            </View>
          </Block>
        </View>

        <View style={{flexGrow: 2, flexBasis: 360, gap: 16}}>
          <Block title="Items">
            <Tonal style={{gap: 8}}>
              {chosen.items.map((i) => (
                <View key={i.id} style={{flexDirection: 'row', justifyContent: 'space-between', gap: 8, minHeight: 32}}>
                  <Text style={[typescale.bodyLarge, {color: colors.onSurface, flex: 1}]}>{i.name}</Text>
                  <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{money(i.cents, currency)}</Text>
                </View>
              ))}
              <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Subtotal</Text>
                <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{money(checkout.subtotalCents, currency)}</Text>
              </View>
            </Tonal>
          </Block>

          <Block title="Tip">
            <View accessibilityRole="radiogroup" accessibilityLabel="Tip" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              {TIPS.map((t) => (
                <Tap key={t.bps} role="radio" checked={tipBps === t.bps} label={t.label} onPress={() => setTipBps(t.bps)} radius={999}
                  style={{minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: tipBps === t.bps ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
                  <Text style={[typescale.labelLarge, {color: tipBps === t.bps ? colors.onSecondaryContainer : colors.onSurface}]}>{t.label}</Text>
                </Tap>
              ))}
            </View>
          </Block>

          <Block title="Payment">
            <View accessibilityRole="radiogroup" accessibilityLabel="Payment method" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              {METHODS.map((m) => (
                <Tap key={m.key} role="radio" checked={method === m.key} label={m.label} onPress={() => setMethod(m.key)} radius={999}
                  style={{minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: method === m.key ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
                  <Text style={[typescale.labelLarge, {color: method === m.key ? colors.onSecondaryContainer : colors.onSurface}]}>{m.label}</Text>
                </Tap>
              ))}
            </View>
            <Tonal style={{gap: 6}}>
              <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Total</Text>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{money(checkout.totalCents, currency)}</Text>
              </View>
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Total = bill ${money(checkout.subtotalCents, currency)} + tip ${money(checkout.tipCents, currency)}`}</Text>
              {lines.map((l, i) => <Text key={`${l.method}-${i}`} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{lineText(l)}</Text>)}
              {paid ? (
                <Text accessibilityLiveRegion="polite" style={[typescale.titleSmall, {color: colors.primary}]}>{'Payment recorded in this session only. No card was charged.'}</Text>
              ) : null}
            </Tonal>
            <View style={{minHeight: 48, justifyContent: 'center'}}>
              <Button variant="filled" size="l" disabled={!!paid || checkout.totalCents <= 0} onPress={() => onPay(chosen.id, checkout.totalCents, lines)}>
                {'Record payment (sample)'}
              </Button>
            </View>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Cash session summary: not in this build.</Text>
          </Block>
        </View>
      </View>
    </ScrollView>
  );
}
