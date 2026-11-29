import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {IconButton} from '../../../components/buttons/IconButton';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Chip} from '../../../components/collections/Chip';
import {Menu} from '../../../components/navigation/Menu';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {eventById, when} from '../data';
import type {GateState} from '../state';
import {KV, Muted} from '../ui';
import {useToast} from '../toast';

export function Tickets() {
  const nav = useAppNav();
  const [s, set] = useAppState<GateState>();
  const {toast, clear} = useToast('tickets');
  const mine = s.tickets.filter((t) => t.status !== 'refunded');
  return (
    <ScreenScroll maxWidth={720}>
      {mine.length === 0 ? (
        <EmptyState variant="empty" headline="No tickets yet" body="Find an event and your tickets will show up here." action={{label: 'Browse events', onPress: () => nav.select('explore')}} />
      ) : (
        <>
          <SectionTitle>{`${mine.length} ticket${mine.length === 1 ? '' : 's'}`}</SectionTitle>
          <SegmentedList onSelect={(i) => nav.push({screen: 'ticket', params: {id: mine[i].id}, title: eventById(mine[i].eventId).title})}
            items={mine.map((t) => { const e = eventById(t.eventId); return {headline: e.title, supporting: `${when(e)} · ${t.tier === 'vip' ? 'VIP' : 'General admission'} · ${t.status === 'used' ? 'Used' : 'Valid'}`}; })} />
        </>
      )}
      <Snackbar inline open={!!toast} action={{label: 'Dismiss', onPress: clear}} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
    </ScreenScroll>
  );
}

export function TicketDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<GateState>();
  const {toast: tt, clear: clearT} = useToast('ticket');
  const t = s.tickets.find((x) => x.id === route.params?.id) ?? s.tickets[0];
  if (!t) return <ScreenScroll><Muted>This ticket is no longer available.</Muted></ScreenScroll>;
  const e = eventById(t.eventId);
  const open = s.menuFor === t.id;
  const act = (k: string) => {
    if (k === 'refund') { set({tickets: s.tickets.map((x) => (x.id === t.id ? {...x, status: 'refunded'} : x)), balance: Math.round((s.balance + t.paid) * 100) / 100, menuFor: null, toast: {screen: 'tickets', msg: `Ticket refunded: ${f.money(t.paid)} credited to your wallet`}}); nav.back(); return; }
    if (k === 'used') { set({tickets: s.tickets.map((x) => (x.id === t.id ? {...x, status: 'used'} : x)), menuFor: null}); return; }
    set({menuFor: null, toast: {screen: 'ticket', msg: 'Ticket link copied (demo)'}});
  };
  return (
    <ScreenScroll maxWidth={520}>
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface, flexShrink: 1}]}>{e.title}</Text>
        <View>
          <IconButton accessibilityLabel="Ticket actions" icon={<Icon name="more_vert" />} onPress={() => set({menuFor: open ? null : t.id})} />
          <View style={{position: 'absolute', end: 0, top: 48, zIndex: 20}}>
            <Menu open={open} accessibilityLabel="Ticket actions" onDismiss={() => set({menuFor: null})} onSelect={act}
              options={[{key: 'share', label: 'Share ticket'}, {key: 'used', label: 'Mark as used', disabled: t.status !== 'valid'}, {key: 'refund', label: 'Refund ticket', disabled: t.status !== 'valid'}]} />
          </View>
        </View>
      </View>
      <View style={{alignItems: 'center', gap: 8, padding: 16, borderRadius: 16, backgroundColor: colors.surfaceContainerHigh}}>
        <Placeholder seed={t.code} height={160} label={`Ticket code ${t.code}`} />
        <Text style={[typescale.headlineMedium, {color: colors.onSurface, letterSpacing: 4}]}>{t.code}</Text>
        <Chip variant="assist" label={t.status === 'valid' ? 'Valid' : 'Used'} icon={t.status === 'valid' ? 'check_circle' : 'task_alt'} />
      </View>
      <View>
        <KV k="When" v={when(e)} />
        <KV k="Venue" v={e.venue} />
        <KV k="Type" v={t.tier === 'vip' ? 'VIP' : 'General admission'} />
      </View>
      {t.status === 'used' ? <Banner tone="info">This ticket was scanned at the gate.</Banner> : null}
      <Button variant="tonal" size="m" onPress={() => { set({selected: e.id, cart: {}, promo: null, promoText: '', promoError: null}); nav.select('event'); }}>View event</Button>
      <Snackbar inline open={!!tt} action={{label: 'Dismiss', onPress: clearT}} onDismiss={clearT}>{tt?.msg ?? ''}</Snackbar>
    </ScreenScroll>
  );
}
