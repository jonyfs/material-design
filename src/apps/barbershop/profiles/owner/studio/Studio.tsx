import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {useSuite} from '../../../features/suite/suite';
import {duration, money} from '../../../features/ui/fmt';
import {Block, Tonal} from '../../../features/ui/ui';
import ownerModel from '../ownerModel';

/** Studio: the shop's team, services, club, cancellation policy, brand and plan. Brand and invites are sample-only. */
export function Studio() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const data = React.useMemo(() => (s.viewState === 'empty' ? null : ownerModel.studioSummary(s.ds)), [s.ds, s.viewState]);
  const [invited, setInvited] = React.useState(false);
  if (!data) {
    return (
      <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
        <Tonal style={{gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>Nothing set up yet</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Add a service and a team member to see them here.</Text>
        </Tonal>
      </ScrollView>
    );
  }
  const policy = data.policy as {freeCancelHours?: number; feeKind?: string; feeValue?: number} | null;
  const fee = policy?.feeKind === 'percent' ? `${policy.feeValue ?? 0}%` : money(policy?.feeValue ?? 0, s.currency);
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 1120, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Studio</Text>
      <Block title="Team">
        {data.team.map((t) => (
          <Tonal key={t.id} level="surfaceContainer" style={{gap: 2}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{t.name}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Roles: ${t.roles.join(', ')}. Status: ${t.status.replace('_', ' ')}.`}</Text>
          </Tonal>
        ))}
        <Button variant="tonal" size="m" onPress={() => setInvited(true)}>Invite a team member (sample)</Button>
        <View accessibilityLiveRegion="polite" accessibilityRole="text">
          {invited ? <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>Sample only: no invite was sent. The demo does not send email or text messages.</Text> : null}
        </View>
      </Block>
      <Block title="Services">
        {data.services.map((x) => (
          <Tonal key={x.id} level="surfaceContainer" style={{gap: 2}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{x.name}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${duration(x.durationMin)}, ${money(x.priceCents, s.currency)}`}</Text>
          </Tonal>
        ))}
      </Block>
      <Block title="Hours">
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Editing opening hours is not in this build. The hours shown to clients come from the engine data.</Text>
      </Block>
      <Block title="Club plans">
        {data.clubPlans.map((p) => (
          <Text key={p.id} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`${p.name}: ${money(p.priceCents, s.currency)} a month`}</Text>
        ))}
      </Block>
      <Block title="Cancellation policy">
        <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`Free cancellation up to ${policy?.freeCancelHours ?? 0} hours before. Late fee: ${fee}.`}</Text>
      </Block>
      <Block title="Brand">
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Preview of ${data.shop.name}, "${data.shop.tagline}". The demo does not save brand changes, so this is read-only.`}</Text>
      </Block>
      <Block title="Plan">
        <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`Plan: ${data.plan}. Plan changes and invoices are not in this build; this screen only shows the current plan.`}</Text>
      </Block>
    </ScrollView>
  );
}
