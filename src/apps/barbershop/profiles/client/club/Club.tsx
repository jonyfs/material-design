import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {Icon} from '../../../../../components/core/Icon';
import {Banner} from '../../../../../components/collections/Banner';
import {Timeline} from '../../../../../components/collections/Timeline';
import {CircularProgress} from '../../../../../components/collections/CircularProgress';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {Snackbar} from '../../../../../components/collections/Snackbar';
import {ScreenScroll, useAppState, Deco, countLabel} from '../../../../_shared';
import {queries, model} from '../../../features/engine/engine';
import {money, dateOf, timeOf, dayOf} from '../../../features/ui/fmt';
import {useSuite, useGap} from '../../../features/suite/suite';
import {Tonal, Block, Num} from '../../../features/ui/ui';
import {useToast, type ClientState} from '../state';

interface Cover { serviceId: string; quantity: number | null }
/** The covered services of a plan, read from the loosely typed row. */
function coversOf(v: unknown): Cover[] {
  if (!Array.isArray(v)) return [];
  const out: Cover[] = [];
  for (const c of v) if (typeof c === 'object' && c !== null && 'serviceId' in c && typeof c.serviceId === 'string' && 'quantity' in c && (c.quantity === null || typeof c.quantity === 'number')) out.push({serviceId: c.serviceId, quantity: c.quantity});
  return out;
}

/** Quota ring, usage timeline and the dunning step of a past-due membership; plans to join when there is no membership. */
export function Club() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const gap = useGap();
  const [st, set] = useAppState<ClientState>();
  const {toast, clear} = useToast('club');
  const fmt = (c: number) => money(c, s.currency);
  const period = queries.monthKey(s.tz, s.nowMs);
  const joined = st.joinedPlan ? s.ds.clubPlans.find((p) => p.id === st.joinedPlan) ?? null : null;
  const plan = joined ?? s.client.clubPlan;
  const member = s.client.club;
  const covers = coversOf(plan?.covers);
  const quota = covers[0]?.quantity ?? null;
  const used = member && !joined ? s.ds.clubUsage.filter((u) => u.membershipId === member.id && u.period === period) : [];
  const left = quota === null ? null : Math.max(0, quota - used.length);
  const dunning = member && member.pastDueSince ? queries.dunningState(Math.floor((s.nowMs - member.pastDueSince) / 86400000)) : null;
  const svcName = (sid: string) => s.ds.services.find((x) => x.id === sid)?.name ?? 'Visit';
  if (!plan && !s.ds.clubPlans.length) return <EmptyState variant="empty" headline="No club here" body="This shop does not run a club yet." />;
  return (
    <ScreenScroll maxWidth={720}>
      <View style={{gap}}>
        {plan && (member || joined) ? (
          <>
            <Tonal level="surfaceContainer" style={{gap: 16, alignItems: 'center', padding: 24}}>
              <View accessible accessibilityRole="image" accessibilityLabel={left === null ? 'Unlimited visits this month' : `${left} of ${countLabel(quota ?? 0, 'covered visit')} left this month`} style={{width: 160, height: 160, alignItems: 'center', justifyContent: 'center'}}>
                <CircularProgress size={160} strokeWidth={14} value={quota === null || left === null ? 1 : left / quota} accessibilityLabel={left === null ? 'Unlimited covered visits this month' : 'Covered visits left this month'} />
                <View style={{position: 'absolute', alignItems: 'center'}}>
                  <Num style={[typescale.displaySmall, {color: colors.onSurface}]}>{left === null ? 'All' : String(left)}</Num>
                  <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{left === null ? 'visits covered' : `of ${quota} left`}</Text>
                </View>
              </View>
              <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{String(plan.name)}</Text>
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, textAlign: 'center'}]}>{`${fmt(joined ? Number(joined.priceCents) : (member?.priceCentsSnapshot ?? 0))} a month. Covers ${covers.map((c) => `${c.quantity === null ? 'unlimited' : c.quantity} ${svcName(c.serviceId)}`).join(' and ')}. Unused visits do not roll over.`}</Text>
            </Tonal>
            {member && dunning ? (
              <Banner tone={dunning === 'past_due' ? 'warning' : 'error'} title={dunning === 'past_due' ? 'Payment due' : 'Membership paused'}>
                {`The last charge failed. We retry every ${model.DUNNING.retryDays} days, pause the club after ${model.DUNNING.suspendDays} days and close it after ${model.DUNNING.closeDays}. Visits are not covered until it is paid.`}
              </Banner>
            ) : null}
            {member && !joined ? (
              <Block title="This month">
                {used.length ? <Timeline events={used.map((u) => ({key: String(u.id), title: svcName(String(u.serviceId)), time: `${dayOf(Number(u.at), s.tz)}, ${timeOf(Number(u.at), s.tz)}`, icon: 'content_cut', status: 'done' as const}))} /> : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No covered visit yet this month.</Text>}
                {member.nextChargeAt ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Next charge ${dateOf(member.nextChargeAt, s.tz)}.`}</Text> : null}
              </Block>
            ) : null}
            {joined ? <Button variant="tonal" size="m" onPress={() => set({joinedPlan: null, toast: {screen: 'club', msg: 'You left the club.'}})}>Leave the club</Button> : null}
          </>
        ) : null}
        {!plan || (!member && !joined) ? (
          <Block title="Join the club">
            {s.ds.clubPlans.filter((p) => p.active).map((p) => {
              const cv = coversOf(p.covers);
              return (
                <Tonal key={p.id} style={{gap: 8}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                    <Deco><Icon name="workspace_premium" /></Deco>
                    <Text style={[typescale.titleMedium, {color: colors.onSurface, flex: 1}]}>{String(p.name)}</Text>
                    <Num style={[typescale.titleMedium, {color: colors.onSurface}]}>{`${fmt(Number(p.priceCents))} / month`}</Num>
                  </View>
                  <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Covers ${cv.map((c) => `${c.quantity === null ? 'unlimited' : c.quantity} ${svcName(c.serviceId)}`).join(' and ')} each month. Cancel any time.`}</Text>
                  <Button variant="filled" size="m" onPress={() => set({joinedPlan: String(p.id), toast: {screen: 'club', msg: `Welcome to ${String(p.name)}. Demo only: nothing is charged.`}})}>{`Join ${String(p.name)}`}</Button>
                </Tonal>
              );
            })}
          </Block>
        ) : null}
        <Snackbar inline open={!!toast} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
      </View>
    </ScreenScroll>
  );
}
