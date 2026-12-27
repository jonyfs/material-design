import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {useScrollableBody} from '../../../../../components/useScrollableBody';
import {useSuite} from '../../../features/suite/suite';
import {money} from '../../../features/ui/fmt';
import {Block, Tonal} from '../../../features/ui/ui';
import ownerModel from '../ownerModel';

const rateLabel = ownerModel.rateLabel;

/** Money: settled payouts (reconciled by the engine) and the commission ESTIMATE, labelled as such on every row. */
export function Money() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [detail, setDetail] = React.useState(false);
  const win = React.useMemo(() => ({fromDay: s.ds.meta.fromDay, toDay: s.ds.meta.toDay}), [s.ds]);
  const payout = React.useMemo(() => (s.viewState === 'empty' ? null : ownerModel.payoutSummary(s.ds)), [s.ds, s.viewState]);
  const commission = React.useMemo(() => (s.viewState === 'empty' ? null : ownerModel.commissionRows(s.ds, win)), [s.ds, s.viewState, win]);
  const byBarber = React.useMemo(() => (s.viewState === 'empty' ? null : ownerModel.commissionByBarber(s.ds, win)), [s.ds, s.viewState, win]);
  const barberScroll = useScrollableBody('Commission by barber');
  const visitScroll = useScrollableBody('Commission per visit');
  if (!payout || !commission || !byBarber || payout.grossCents === 0) {
    return (
      <View style={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
        <Tonal style={{gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>No payouts yet</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Payouts appear once paid visits settle. Nothing is owed to anyone in this window.</Text>
        </Tonal>
      </View>
    );
  }
  return (
    <View style={{padding: 16, gap: 16, width: '100%', maxWidth: 1120, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Money</Text>
      <View accessibilityLiveRegion="polite" accessibilityRole="text">
        <Text style={[typescale.bodyMedium, {color: payout.ok ? colors.onSurfaceVariant : colors.error}]}>
          {payout.ok ? 'Payouts reconcile: gross, fees and net agree.' : `Payouts do not reconcile: ${payout.problems.join('; ')}`}
        </Text>
      </View>
      <Block title="Settled payouts">
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
          {[
            {label: 'Gross', value: payout.grossCents},
            {label: 'Provider fees', value: payout.providerFeeCents},
            {label: 'Platform fees', value: payout.platformFeeCents},
            {label: 'Net', value: payout.netCents},
          ].map((t) => (
            <Tonal key={t.label} style={{flexGrow: 1, flexBasis: 160, gap: 4}}>
              <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{t.label}</Text>
              <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{money(t.value, s.currency)}</Text>
            </Tonal>
          ))}
        </View>
      </Block>
      <Block title="Commission by barber (estimate)">
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Estimate, not paid. Base ${money(commission.baseCents, s.currency)}, commission ${money(commission.commissionCents, s.currency)}.`}</Text>
        <ScrollView style={{maxHeight: 360}} contentContainerStyle={{gap: 8}} accessibilityLabel="Commission by barber" {...barberScroll}>
          {byBarber.rows.map((r) => (
            <Tonal key={r.membershipId} level="surfaceContainer" style={{gap: 2}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{r.barber}</Text>
              <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Estimate: ${money(r.commissionCents, s.currency)} on ${money(r.baseCents, s.currency)} from ${r.count} visits at ${rateLabel(r.rateBps)}`}</Text>
            </Tonal>
          ))}
        </ScrollView>
        <Button variant="text" size="m" onPress={() => setDetail((d) => !d)}>{detail ? 'Hide each visit' : `Show each visit (${commission.lines.length})`}</Button>
        {detail ? (
          <ScrollView style={{maxHeight: 360}} contentContainerStyle={{gap: 8}} accessibilityLabel="Commission per visit" {...visitScroll}>
            {commission.lines.map((l) => (
              <Tonal key={l.appointmentId} style={{gap: 2}} level="surfaceContainer">
                <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{l.barber}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Estimate: ${money(l.commissionCents, s.currency)} on ${money(l.baseCents, s.currency)} at ${rateLabel(l.rateBps)}`}</Text>
              </Tonal>
            ))}
          </ScrollView>
        ) : null}
      </Block>
    </View>
  );
}
