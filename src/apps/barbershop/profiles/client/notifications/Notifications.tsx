import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Chip} from '../../../../../components/collections/Chip';
import {Button} from '../../../../../components/buttons/Button';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {Icon} from '../../../../../components/core/Icon';
import {ScreenScroll, useAppNav, useAppState, Deco} from '../../../../_shared';
import {money, timeOf, dayOf, personName} from '../../../features/ui/fmt';
import {useSuite} from '../../../features/suite/suite';
import {Tonal} from '../../../features/ui/ui';
import type {ClientState} from '../state';

const FILTERS: {key: ClientState['filter']; label: string}[] = [{key: 'all', label: 'All'}, {key: 'reminder', label: 'Reminders'}, {key: 'offer', label: 'Offers'}, {key: 'fee', label: 'Fees'}];
const KIND: Record<string, ClientState['filter']> = {reminder: 'reminder', waitlist_offer: 'offer', fee_charged: 'fee'};
const ICON: Record<string, string> = {reminder: 'alarm', waitlist_offer: 'hourglass_top', fee_charged: 'receipt_long'};

/** Notifications of the last 90 days for this client, with a filter and the action inside the row, no extra navigation. */
export function Notifications() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const nav = useAppNav();
  const [filter, set] = useAppState<ClientState, ClientState['filter']>((x) => x.filter);
  const mine = React.useMemo(() => s.ds.notifications.filter((n) => n.customerId === s.client.customer.id).sort((a, b) => Number(b.at) - Number(a.at)), [s.ds, s.client.customer.id]);
  const shown = mine.filter((n) => filter === 'all' || KIND[String(n.kind)] === filter);
  const appts = React.useMemo(() => new Map(s.ds.appointments.map((a) => [a.id, a])), [s.ds]);
  const line = (n: (typeof mine)[number]) => {
    const a = appts.get(String(n.refId));
    const when = a ? `${dayOf(a.startMs, s.tz)} at ${timeOf(a.startMs, s.tz)}` : 'your visit';
    const who = a ? personName(s.ds, s.ds.memberships.find((m) => m.id === a.membershipId)?.personId ?? '') : '';
    if (n.kind === 'reminder') return `Reminder: ${when} with ${who}.`;
    if (n.kind === 'waitlist_offer') return `A time opened up: ${when} with ${who}. Offers expire fast.`;
    return `A late cancellation fee of ${a ? money(a.totalCents, s.currency) : ''} applied to ${when}.`;
  };
  return (
    <ScreenScroll maxWidth={720}>
      <View accessibilityRole="toolbar" accessibilityLabel="Filter notifications" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {FILTERS.map((f) => <Chip key={f.key} variant="filter" label={f.label} selected={filter === f.key} onPress={() => set({filter: f.key})} />)}
      </View>
      {s.viewState === 'empty' || s.client.isNew || shown.length === 0
        ? <EmptyState variant="empty" compact headline="No notifications" body="Reminders and offers from the shop show up here." />
        : shown.slice(0, 40).map((n) => {
          const a = appts.get(String(n.refId));
          return (
            <Tonal key={n.id} style={{gap: 8}}>
              <View style={{flexDirection: 'row', gap: 12, alignItems: 'flex-start'}}>
                <Deco><Icon name={ICON[String(n.kind)] ?? 'notifications'} /></Deco>
                <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>{line(n)}</Text>
              </View>
              {a && n.kind === 'reminder' && s.client.visits.some((v) => v.id === a.id) ? (
                <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
                  <Button variant="tonal" size="m" onPress={() => nav.push({screen: 'visit', params: {id: a.id}, title: 'Your visit'})}>View visit</Button>
                </View>
              ) : null}
            </Tonal>
          );
        })}
    </ScreenScroll>
  );
}
